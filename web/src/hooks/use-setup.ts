import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { saveRefreshToken, saveToken } from "@/services/auth";
import {
  completeSetup,
  getSetupStatus,
  testSetupMail,
} from "@/services/setup";

export function useSetupStatus() {
  return useQuery({
    queryKey: ["setup-status"],
    queryFn: getSetupStatus,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useTestSetupMail() {
  return useMutation({
    mutationFn: testSetupMail,
  });
}

export function useCompleteSetup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: completeSetup,
    onSuccess: (data) => {
      saveToken(data.token);
      saveRefreshToken(data.refreshToken);
      queryClient.setQueryData(["setup-status"], {
        needsSetup: false,
        hasSystemMail: true,
      });
      queryClient.invalidateQueries({ queryKey: ["setup-status"] });
    },
  });
}
