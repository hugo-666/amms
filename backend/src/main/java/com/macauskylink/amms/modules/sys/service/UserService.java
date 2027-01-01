package com.macauskylink.amms.modules.sys.service;

import com.macauskylink.amms.modules.sys.dto.request.UserCreateRequest;
import com.macauskylink.amms.modules.sys.dto.request.UserQuery;
import com.macauskylink.amms.modules.sys.dto.request.UserUpdateRequest;
import com.macauskylink.amms.modules.sys.dto.response.DepartmentNodeResponse;
import com.macauskylink.amms.modules.sys.dto.response.UserPageResponse;
import com.macauskylink.amms.modules.sys.dto.response.UserResponse;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;

public interface UserService {

    UserPageResponse pageUsers(AuthPrincipal principal, UserQuery query);

    List<DepartmentNodeResponse> departmentTree(AuthPrincipal principal);

    UserResponse createUser(AuthPrincipal principal, UserCreateRequest request);

    UserResponse updateUser(AuthPrincipal principal, Long id, UserUpdateRequest request);

    void deleteUser(AuthPrincipal principal, Long id);
}
