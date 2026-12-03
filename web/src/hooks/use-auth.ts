import { useMutation, useQuery } from "@tanstack/react-query";

import {
  getMe,
  logout,
  requestLoginCode,
  saveRefreshToken,
  saveToken,
  verifyLoginCode,
} from "@/services/auth";

import type { Permission } from "@artisancode/api-types";

export function useRequestLoginCode() {
  return useMutation({
    mutationFn: requestLoginCode,
  });
}

export function useVerifyLoginCode() {
  return useMutation({
    mutationFn: verifyLoginCode,
    onSuccess: (data) => {
      saveToken(data.token);
      saveRefreshToken(data.refreshToken);
    },
  });
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    retry: false,
    staleTime: Infinity,
  });
}

// ponytail: reads straight from the useMe() cache — no separate permissions
// store needed, `/users/me` is already the single source of truth for it.
export function useHasPermission(permission: Permission): boolean {
  const { data } = useMe();
  return data?.permissions?.includes(permission) ?? false;
}

export { logout };
