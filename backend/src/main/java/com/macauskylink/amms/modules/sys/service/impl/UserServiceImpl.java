package com.macauskylink.amms.modules.sys.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.sys.SysErrorCodes;
import com.macauskylink.amms.modules.sys.dto.request.UserCreateRequest;
import com.macauskylink.amms.modules.sys.dto.request.UserQuery;
import com.macauskylink.amms.modules.sys.dto.request.UserUpdateRequest;
import com.macauskylink.amms.modules.sys.dto.response.DepartmentNodeResponse;
import com.macauskylink.amms.modules.sys.dto.response.UserPageResponse;
import com.macauskylink.amms.modules.sys.dto.response.UserResponse;
import com.macauskylink.amms.modules.sys.entity.SysDepartment;
import com.macauskylink.amms.modules.sys.entity.SysRole;
import com.macauskylink.amms.modules.sys.entity.SysTenant;
import com.macauskylink.amms.modules.sys.entity.SysUser;
import com.macauskylink.amms.modules.sys.mapper.SysDepartmentMapper;
import com.macauskylink.amms.modules.sys.mapper.SysRoleMapper;
import com.macauskylink.amms.modules.sys.mapper.SysTenantMapper;
import com.macauskylink.amms.modules.sys.mapper.SysUserMapper;
import com.macauskylink.amms.modules.sys.service.UserService;
import com.macauskylink.amms.security.AuthPrincipal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 用户管理：按租户隔离的分页查询（用户名/用户ID/性别/状态/备注/创建时间/部门含子部门）、
 * 部门树、创建/更新/删除。内置管理员 admin 与当前登录账号不能被停用或删除；
 * 密码只存 BCrypt 哈希，任何响应都不回传。
 */
@Service
public class UserServiceImpl implements UserService {

    private static final Set<String> GENDERS = Set.of("male", "female", "unknown");
    private static final Set<String> USER_TYPES = Set.of("general", "auditor", "administrator");
    private static final String DEFAULT_USER_TYPE = "general";
    private static final int STATUS_ENABLED = 1;
    private static final int STATUS_DISABLED = 0;
    private static final String PROTECTED_ADMIN = "admin";
    private static final String ADMIN_ROLE = "admin";
    private static final String DEFAULT_LOCALE = "en-US";
    private static final String DEFAULT_TIMEZONE = "Asia/Macau";
    private static final long MAX_PAGE_SIZE = 100;

    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final SysDepartmentMapper departmentMapper;
    private final SysTenantMapper tenantMapper;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImpl(
            SysUserMapper userMapper,
            SysRoleMapper roleMapper,
            SysDepartmentMapper departmentMapper,
            SysTenantMapper tenantMapper,
            PasswordEncoder passwordEncoder) {
        this.userMapper = userMapper;
        this.roleMapper = roleMapper;
        this.departmentMapper = departmentMapper;
        this.tenantMapper = tenantMapper;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public UserPageResponse pageUsers(AuthPrincipal principal, UserQuery query) {
        Long tenantId = resolveTenantId(principal);
        long page = Math.max(1, query.page());
        long pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, query.pageSize()));

        LambdaQueryWrapper<SysUser> wrapper = Wrappers.<SysUser>lambdaQuery()
                .eq(SysUser::getTenantId, tenantId);
        String username = trimToNull(query.username());
        if (username != null) {
            wrapper.like(SysUser::getUsername, username);
        }
        if (query.userId() != null) {
            wrapper.eq(SysUser::getId, query.userId());
        }
        String gender = trimToNull(query.gender());
        if (gender != null) {
            if (!GENDERS.contains(gender)) {
                throw new BusinessException(400, "Invalid gender filter");
            }
            wrapper.eq(SysUser::getGender, gender);
        }
        if (query.status() != null) {
            if (query.status() != STATUS_ENABLED && query.status() != STATUS_DISABLED) {
                throw new BusinessException(400, "Invalid status filter");
            }
            wrapper.eq(SysUser::getStatus, query.status());
        }
        String remark = trimToNull(query.remark());
        if (remark != null) {
            wrapper.like(SysUser::getRemark, remark);
        }
        LocalDate from = parseDate(query.createdFrom(), "createdFrom");
        if (from != null) {
            wrapper.ge(SysUser::getCreatedAt, from.atStartOfDay());
        }
        LocalDate to = parseDate(query.createdTo(), "createdTo");
        if (to != null) {
            wrapper.lt(SysUser::getCreatedAt, to.plusDays(1).atStartOfDay());
        }
        if (query.departmentId() != null) {
            wrapper.in(SysUser::getDepartmentId, departmentWithDescendants(tenantId, query.departmentId()));
        }
        wrapper.orderByDesc(SysUser::getCreatedAt).orderByDesc(SysUser::getId);

        Page<SysUser> result = userMapper.selectPage(new Page<>(page, pageSize), wrapper);
        return new UserPageResponse(toResponses(tenantId, result.getRecords()), result.getTotal(), page, pageSize);
    }

    @Override
    public List<DepartmentNodeResponse> departmentTree(AuthPrincipal principal) {
        Long tenantId = resolveTenantId(principal);
        Map<Long, List<SysDepartment>> byParent = new LinkedHashMap<>();
        for (SysDepartment department : listDepartments(tenantId)) {
            long parentId = department.getParentId() == null ? 0L : department.getParentId();
            byParent.computeIfAbsent(parentId, key -> new ArrayList<>()).add(department);
        }
        return buildDepartmentChildren(byParent, 0L);
    }

    @Override
    @Transactional
    public UserResponse createUser(AuthPrincipal principal, UserCreateRequest request) {
        Long tenantId = resolveTenantId(principal);
        String username = request.username().trim();
        String nickname = request.nickname().trim();
        String gender = normalizeGender(request.gender());
        Integer status = request.status() == null ? STATUS_ENABLED : request.status();
        validateStatus(status);
        validateDepartment(tenantId, request.departmentId());
        List<Long> roleIds = resolveRoleIds(tenantId, request.roleCodes());
        String remark = trimToNull(request.remark());
        String englishName = trimToNull(request.englishName());
        String employeeNo = trimToNull(request.employeeNo());
        String userType = normalizeUserType(request.userType(), DEFAULT_USER_TYPE);
        String email = normalizeEmail(request.email());
        String phone = trimToNull(request.phone());
        Integer accountExpired = normalizeFlag(request.accountExpired(), 0, "accountExpired");
        Integer accountLocked = normalizeFlag(request.accountLocked(), 0, "accountLocked");
        String passwordHash = passwordEncoder.encode(request.password());

        SysUser existing = userMapper.selectAnyByUsername(tenantId, username);
        Long userId;
        if (existing != null) {
            if (existing.getDeleted() == null || existing.getDeleted() == 0) {
                throw BusinessException.conflict(SysErrorCodes.USER_USERNAME_EXISTS, "Username already exists");
            }
            // 唯一索引覆盖已逻辑删除的行：同用户名被删除后直接恢复复用
            userMapper.restore(existing.getId(), passwordHash, nickname, englishName, employeeNo,
                    userType, email, phone, request.accountValidUntil(), accountExpired, accountLocked,
                    gender, status, request.departmentId(), remark, principal.username());
            userMapper.deleteUserRoles(existing.getId());
            userId = existing.getId();
        } else {
            SysUser user = new SysUser();
            user.setTenantId(tenantId);
            user.setUsername(username);
            user.setPasswordHash(passwordHash);
            user.setNickname(nickname);
            user.setEnglishName(englishName);
            user.setEmployeeNo(employeeNo);
            user.setUserType(userType);
            user.setEmail(email);
            user.setPhone(phone);
            user.setAccountValidUntil(request.accountValidUntil());
            user.setAccountExpired(accountExpired);
            user.setAccountLocked(accountLocked);
            user.setGender(gender);
            user.setStatus(status);
            user.setDepartmentId(request.departmentId());
            user.setRemark(remark);
            user.setLocale(DEFAULT_LOCALE);
            user.setTimezone(DEFAULT_TIMEZONE);
            user.setCreatedBy(principal.username());
            user.setUpdatedBy(principal.username());
            userMapper.insert(user);
            userId = user.getId();
        }
        replaceRoles(userId, roleIds);
        return loadUserResponse(tenantId, userId);
    }

    @Override
    @Transactional
    public UserResponse updateUser(AuthPrincipal principal, Long id, UserUpdateRequest request) {
        Long tenantId = resolveTenantId(principal);
        SysUser user = loadUser(tenantId, id);
        boolean isSelf = user.getId().equals(principal.userId());
        boolean protectedAdmin = PROTECTED_ADMIN.equals(user.getUsername());

        Integer status = request.status() == null ? user.getStatus() : request.status();
        validateStatus(status);
        if (status == STATUS_DISABLED && (isSelf || protectedAdmin)) {
            throw BusinessException.conflict(
                    SysErrorCodes.USER_PROTECTED, "Built-in administrator or current account cannot be disabled");
        }
        validateDepartment(tenantId, request.departmentId());
        List<Long> roleIds = null;
        if (request.roleCodes() != null) {
            boolean keepsAdmin = request.roleCodes().stream()
                    .filter(Objects::nonNull)
                    .anyMatch(code -> ADMIN_ROLE.equals(code.trim()));
            if (protectedAdmin && !keepsAdmin) {
                throw BusinessException.conflict(
                        SysErrorCodes.USER_PROTECTED, "Built-in administrator must keep the admin role");
            }
            roleIds = resolveRoleIds(tenantId, request.roleCodes());
        }

        String userType = request.userType() == null
                ? user.getUserType()
                : normalizeUserType(request.userType(), DEFAULT_USER_TYPE);
        Integer accountExpired = normalizeFlag(request.accountExpired(), user.getAccountExpired(), "accountExpired");
        Integer accountLocked = normalizeFlag(request.accountLocked(), user.getAccountLocked(), "accountLocked");
        LambdaUpdateWrapper<SysUser> update = Wrappers.<SysUser>lambdaUpdate()
                .eq(SysUser::getId, user.getId())
                .eq(SysUser::getTenantId, tenantId)
                .set(SysUser::getNickname, request.nickname().trim())
                .set(SysUser::getEnglishName, trimToNull(request.englishName()))
                .set(SysUser::getEmployeeNo, trimToNull(request.employeeNo()))
                .set(SysUser::getUserType, userType)
                .set(SysUser::getEmail, normalizeEmail(request.email()))
                .set(SysUser::getPhone, trimToNull(request.phone()))
                .set(SysUser::getAccountValidUntil, request.accountValidUntil())
                .set(SysUser::getAccountExpired, accountExpired)
                .set(SysUser::getAccountLocked, accountLocked)
                .set(SysUser::getGender, normalizeGender(request.gender()))
                .set(SysUser::getStatus, status)
                .set(SysUser::getDepartmentId, request.departmentId())
                .set(SysUser::getRemark, trimToNull(request.remark()))
                .set(SysUser::getUpdatedBy, principal.username())
                .set(SysUser::getUpdatedAt, LocalDateTime.now());
        String password = trimToNull(request.password());
        if (password != null) {
            update.set(SysUser::getPasswordHash, passwordEncoder.encode(password));
        }
        userMapper.update(null, update);
        if (roleIds != null) {
            replaceRoles(user.getId(), roleIds);
        }
        return loadUserResponse(tenantId, user.getId());
    }

    @Override
    @Transactional
    public void deleteUser(AuthPrincipal principal, Long id) {
        Long tenantId = resolveTenantId(principal);
        SysUser user = loadUser(tenantId, id);
        if (user.getId().equals(principal.userId())) {
            throw BusinessException.conflict(SysErrorCodes.USER_PROTECTED, "Cannot delete current account");
        }
        if (PROTECTED_ADMIN.equals(user.getUsername())) {
            throw BusinessException.conflict(SysErrorCodes.USER_PROTECTED, "Built-in administrator cannot be deleted");
        }
        userMapper.deleteUserRoles(user.getId());
        userMapper.deleteById(user.getId());
    }

    private List<UserResponse> toResponses(Long tenantId, List<SysUser> users) {
        if (users.isEmpty()) {
            return List.of();
        }
        Map<Long, String> departmentNames = listDepartments(tenantId).stream()
                .collect(Collectors.toMap(SysDepartment::getId, SysDepartment::getName, (first, second) -> first));
        List<Long> userIds = users.stream().map(SysUser::getId).toList();
        Map<Long, List<String>> rolesByUser = new HashMap<>();
        for (Map<String, Object> row : roleMapper.selectCodesByUserIds(userIds)) {
            Object rawUserId = row.containsKey("userId") ? row.get("userId") : row.get("userid");
            if (rawUserId == null) {
                continue;
            }
            long userId = ((Number) rawUserId).longValue();
            rolesByUser.computeIfAbsent(userId, key -> new ArrayList<>()).add(String.valueOf(row.get("code")));
        }
        return users.stream()
                .map(user -> new UserResponse(
                        user.getId(),
                        user.getUsername(),
                        user.getNickname(),
                        user.getEnglishName(),
                        user.getEmployeeNo(),
                        user.getUserType(),
                        user.getEmail(),
                        user.getPhone(),
                        user.getAccountValidUntil(),
                        user.getAccountExpired(),
                        user.getAccountLocked(),
                        user.getGender(),
                        user.getStatus(),
                        user.getDepartmentId(),
                        user.getDepartmentId() == null ? null : departmentNames.get(user.getDepartmentId()),
                        user.getRemark(),
                        rolesByUser.getOrDefault(user.getId(), List.of()),
                        user.getUpdatedBy(),
                        user.getUpdatedAt(),
                        user.getCreatedAt()))
                .toList();
    }

    private UserResponse loadUserResponse(Long tenantId, Long id) {
        SysUser saved = userMapper.selectById(id);
        if (saved == null) {
            throw BusinessException.notFound(SysErrorCodes.USER_NOT_FOUND, "User not found");
        }
        return toResponses(tenantId, List.of(saved)).get(0);
    }

    private SysUser loadUser(Long tenantId, Long id) {
        SysUser user = userMapper.selectOne(Wrappers.<SysUser>lambdaQuery()
                .eq(SysUser::getTenantId, tenantId)
                .eq(SysUser::getId, id));
        if (user == null) {
            throw BusinessException.notFound(SysErrorCodes.USER_NOT_FOUND, "User not found");
        }
        return user;
    }

    private List<SysDepartment> listDepartments(Long tenantId) {
        return departmentMapper.selectList(Wrappers.<SysDepartment>lambdaQuery()
                .eq(SysDepartment::getTenantId, tenantId)
                .orderByAsc(SysDepartment::getSort)
                .orderByAsc(SysDepartment::getId));
    }

    private List<DepartmentNodeResponse> buildDepartmentChildren(
            Map<Long, List<SysDepartment>> byParent, long parentId) {
        List<DepartmentNodeResponse> nodes = new ArrayList<>();
        for (SysDepartment department : byParent.getOrDefault(parentId, List.of())) {
            nodes.add(new DepartmentNodeResponse(
                    department.getId(),
                    department.getParentId(),
                    department.getName(),
                    buildDepartmentChildren(byParent, department.getId())));
        }
        return nodes;
    }

    /** 所选部门本身加上全部子孙部门，用于部门筛选 */
    private List<Long> departmentWithDescendants(Long tenantId, Long rootId) {
        Map<Long, List<Long>> childrenByParent = new HashMap<>();
        for (SysDepartment department : listDepartments(tenantId)) {
            if (department.getParentId() != null) {
                childrenByParent.computeIfAbsent(department.getParentId(), key -> new ArrayList<>())
                        .add(department.getId());
            }
        }
        Set<Long> collected = new LinkedHashSet<>();
        Deque<Long> queue = new ArrayDeque<>();
        queue.add(rootId);
        while (!queue.isEmpty()) {
            Long current = queue.poll();
            if (!collected.add(current)) {
                continue;
            }
            for (Long child : childrenByParent.getOrDefault(current, List.of())) {
                if (!collected.contains(child)) {
                    queue.add(child);
                }
            }
        }
        return new ArrayList<>(collected);
    }

    private List<Long> resolveRoleIds(Long tenantId, List<String> codes) {
        if (codes == null) {
            return List.of();
        }
        Set<String> distinct = codes.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(code -> !code.isEmpty())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        if (distinct.isEmpty()) {
            return List.of();
        }
        List<SysRole> roles = roleMapper.selectList(Wrappers.<SysRole>lambdaQuery()
                .eq(SysRole::getTenantId, tenantId)
                .in(SysRole::getCode, distinct));
        if (roles.size() != distinct.size()) {
            Set<String> found = roles.stream().map(SysRole::getCode).collect(Collectors.toSet());
            String missing = distinct.stream().filter(code -> !found.contains(code)).findFirst().orElse("?");
            throw new BusinessException(SysErrorCodes.USER_ROLE_NOT_FOUND, "Unknown role code: " + missing);
        }
        return roles.stream().map(SysRole::getId).toList();
    }

    private void replaceRoles(Long userId, List<Long> roleIds) {
        userMapper.deleteUserRoles(userId);
        for (Long roleId : roleIds) {
            userMapper.insertUserRole(userId, roleId);
        }
    }

    private void validateDepartment(Long tenantId, Long departmentId) {
        if (departmentId == null) {
            return;
        }
        SysDepartment department = departmentMapper.selectOne(Wrappers.<SysDepartment>lambdaQuery()
                .eq(SysDepartment::getTenantId, tenantId)
                .eq(SysDepartment::getId, departmentId));
        if (department == null) {
            throw new BusinessException(SysErrorCodes.DEPARTMENT_NOT_FOUND, "Department not found");
        }
    }

    private void validateStatus(Integer status) {
        if (status == null || (status != STATUS_ENABLED && status != STATUS_DISABLED)) {
            throw new BusinessException(400, "Invalid status");
        }
    }

    private String normalizeGender(String value) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            return null;
        }
        if (!GENDERS.contains(trimmed)) {
            throw new BusinessException(400, "Invalid gender");
        }
        return trimmed;
    }

    private String normalizeUserType(String value, String fallback) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            return fallback;
        }
        if (!USER_TYPES.contains(trimmed)) {
            throw new BusinessException(400, "Invalid userType");
        }
        return trimmed;
    }

    private String normalizeEmail(String value) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            return null;
        }
        if (!trimmed.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            throw new BusinessException(400, "Invalid email");
        }
        return trimmed;
    }

    private Integer normalizeFlag(Integer value, Integer fallback, String field) {
        if (value == null) {
            return fallback == null ? 0 : fallback;
        }
        if (value != 0 && value != 1) {
            throw new BusinessException(400, "Invalid " + field);
        }
        return value;
    }

    private LocalDate parseDate(String value, String field) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            return null;
        }
        try {
            return LocalDate.parse(trimmed);
        } catch (DateTimeParseException exception) {
            throw new BusinessException(400, "Invalid " + field + ", expected yyyy-MM-dd");
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Long resolveTenantId(AuthPrincipal principal) {
        if (principal == null) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Unauthorized");
        }
        SysTenant tenant = tenantMapper.selectOne(Wrappers.<SysTenant>lambdaQuery()
                .eq(SysTenant::getCode, principal.tenantId())
                .eq(SysTenant::getStatus, STATUS_ENABLED));
        if (tenant == null) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Tenant is unavailable");
        }
        return tenant.getId();
    }
}
