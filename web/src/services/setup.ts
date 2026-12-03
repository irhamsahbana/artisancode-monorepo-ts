import { httpClient } from "@artisancode/http-client";

import { env } from "@/config/env";
import { camelKeys } from "@/lib/api";

import type { LoginRes } from "@artisancode/api-types";
import type { RestResponse } from "@artisancode/types";

export interface SetupStatusRes {
  needsSetup: boolean;
  hasSystemMail: boolean;
}

export interface SetupReq {
  token: string;
  name: string;
  email: string;
  password: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUsername: string;
  smtpPassword: string;
  smtpFromEmail?: string;
  smtpFromName?: string;
}

export interface SetupTestMailReq {
  token: string;
  email: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUsername: string;
  smtpPassword: string;
  smtpFromEmail?: string;
  smtpFromName?: string;
}

export async function getSetupStatus(): Promise<SetupStatusRes> {
  const res = await httpClient<RestResponse>(
    env.API_BASE_URL,
    "/api/setup/status",
    { method: "GET" },
  );
  return camelKeys<SetupStatusRes>(res.data.data);
}

export async function testSetupMail(req: SetupTestMailReq): Promise<void> {
  await httpClient<RestResponse>(env.API_BASE_URL, "/api/setup/test-mail", {
    method: "POST",
    body: req,
  });
}

export async function completeSetup(req: SetupReq): Promise<LoginRes> {
  const res = await httpClient<RestResponse>(env.API_BASE_URL, "/api/setup", {
    method: "POST",
    body: req,
  });
  return camelKeys<LoginRes>(res.data.data);
}
