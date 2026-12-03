import * as Entity from '@/entities/user.entity'

export interface IUserUsecase {
  create(req: Entity.CreateUserReq): Promise<Entity.User>
  refreshToken(req: Entity.RefreshTokenReq): Promise<Entity.LoginRes | null>
  findList(req: Entity.GetUserReq): Promise<Entity.UserList>
  findById(id: string): Promise<Entity.User | null>
  update(req: Entity.UpdateUserReq): Promise<Entity.User>
  delete(id: string, requestedById: string): Promise<void>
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
  delete(id: string): Promise<void>
}
