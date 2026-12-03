import * as Entity from '@/entities/user.entity'

export interface IUserUsecase {
  create(req: Entity.CreateUserReq, invitedByName?: string): Promise<Entity.CreateUserRes>
  refreshToken(req: Entity.RefreshTokenReq): Promise<Entity.LoginRes | null>
  findList(req: Entity.GetUserReq): Promise<Entity.UserList>
  findById(id: string): Promise<Entity.User | null>
  update(req: Entity.UpdateUserReq, invitedByName?: string): Promise<Entity.User>
  delete(id: string, requestedById: string): Promise<void>
  resendInvite(userId: string, invitedByName?: string): Promise<{ message: string }>
}

export interface IUserRepo {
  create(req: Entity.CreateUserReq): Promise<Entity.User>
  checkExistingUser(email: string): Promise<boolean>
  findList(req: Entity.GetUserReq): Promise<Entity.UserList>
  findById(id: string): Promise<Entity.User | null>
  findByPhone(phone: string): Promise<Entity.User | null>
  findByEmailForLogin(email: string): Promise<Entity.User | null>
  update(req: Entity.UpdateUserReq): Promise<Entity.User>
  updateEmailAndBumpTokenVersion(id: string, email: string): Promise<Entity.User | null>
  activateUser(id: string): Promise<Entity.User | null>
  updateInvitedAt(id: string, invitedAt: Date): Promise<void>
  delete(id: string): Promise<void>
}
