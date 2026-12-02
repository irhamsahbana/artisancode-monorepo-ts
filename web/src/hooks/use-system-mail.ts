import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  systemMailService,
  type TestSystemMailReq,
  type UpsertSystemMailReq,
} from "@/services/system-mail";

const QUERY_KEY = ["system-mail"] as const;

export function useSystemMailSettings() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: systemMailService.get,
  });
}

export function useUpdateSystemMail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: UpsertSystemMailReq) => systemMailService.update(req),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useTestSystemMail() {
  return useMutation({
    mutationFn: (req: TestSystemMailReq) => systemMailService.test(req),
  });
}
