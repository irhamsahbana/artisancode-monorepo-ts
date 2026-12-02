import { api } from "@/lib/api";

export interface SystemMailSettings {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromAddress: string;
  fromName: string | null;
  hasPassword: boolean;
}

export interface UpsertSystemMailReq {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password?: string;
  fromAddress?: string | null;
  fromName?: string | null;
}

export interface TestSystemMailReq extends UpsertSystemMailReq {
  to?: string;
}

export const systemMailService = {
  get: () => api.get<SystemMailSettings | null>("/system-mail"),
  update: (req: UpsertSystemMailReq) =>
    api.put<SystemMailSettings>("/system-mail", {
      host: req.host,
      port: req.port,
      secure: req.secure,
      username: req.username,
      password: req.password,
      from_address: req.fromAddress ?? "",
      from_name: req.fromName ?? "",
    }),
  test: (req: TestSystemMailReq) =>
    api.post<null>("/system-mail/test", {
      host: req.host,
      port: req.port,
      secure: req.secure,
      username: req.username,
      password: req.password,
      from_address: req.fromAddress ?? "",
      from_name: req.fromName ?? "",
      to: req.to ?? "",
    }),
};
