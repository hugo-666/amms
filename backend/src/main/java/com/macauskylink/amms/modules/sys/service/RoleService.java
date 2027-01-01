package com.macauskylink.amms.modules.sys.service;

import com.macauskylink.amms.modules.sys.dto.request.RoleCreateRequest;
import com.macauskylink.amms.modules.sys.dto.request.RoleUpdateRequest;
import com.macauskylink.amms.modules.sys.dto.response.PermissionResponse;
import com.macauskylink.amms.modules.sys.dto.response.PermissionTreeNode;
import com.macauskylink.amms.modules.sys.dto.response.RoleResponse;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;

public interface RoleService {

    List<RoleResponse> listRoles(AuthPrincipal principal);

    List<PermissionResponse> listPermissions(AuthPrincipal principal);

    List<PermissionTreeNode> listPermissionTree(AuthPrincipal principal);

    RoleResponse createRole(AuthPrincipal principal, RoleCreateRequest request);

    RoleResponse updateRole(AuthPrincipal principal, Long id, RoleUpdateRequest request);

    void deleteRole(AuthPrincipal principal, Long id);
}
