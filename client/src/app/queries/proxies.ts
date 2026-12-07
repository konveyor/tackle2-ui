import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { DEFAULT_REFETCH_INTERVAL } from "@app/Constants";
import { Proxy } from "@app/api/models";
import { getProxies, updateProxy } from "@app/api/rest";

const ProxiesTasksQueryKey = "proxies";

export const useFetchProxies = (
  refetchInterval: number | false = DEFAULT_REFETCH_INTERVAL
) => {
  const { isLoading, data, error } = useQuery({
    queryKey: [ProxiesTasksQueryKey],
    queryFn: getProxies,
    onError: (error) => console.log("error, ", error),
    refetchInterval,
  });
  return {
    proxies: data || [],
    isFetching: isLoading,
    fetchError: error as AxiosError,
  };
};

export const useUpdateProxyMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (proxies: Proxy[]) =>
      Promise.allSettled(proxies.map(updateProxy)),
    onSuccess: (results) => {
      if (results.some(({ status }) => status === "fulfilled")) {
        return queryClient.invalidateQueries({
          queryKey: [ProxiesTasksQueryKey],
        });
      }
    },
  });
};
