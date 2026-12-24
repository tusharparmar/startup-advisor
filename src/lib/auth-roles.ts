import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, ownerAc } from "better-auth/plugins/organization/access";

export const accessControl = createAccessControl(defaultStatements);

// Only owners manage members, invitations and the workspace itself.
export const roles = {
  owner: accessControl.newRole(ownerAc.statements),
  admin: accessControl.newRole({ organization: [], member: [], invitation: [] }),
  member: accessControl.newRole({ organization: [], member: [], invitation: [] }),
};
