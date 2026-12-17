import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isStaffRole, type LoginInput, type SignupInput, type User } from '@orderhub/shared';
import { api, ApiRequestError } from '@/lib/api';

export const ME_KEY = ['auth', 'me'] as const;

async function fetchMe(): Promise<User | null> {
  try {
    return (await api.me()).data;
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 401) return null;
    throw err;
  }
}

/** The logged-in user comes from GET /auth/me (the JWT itself is an httpOnly cookie the app can't read). */
export function useAuth() {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: 5 * 60 * 1000, retry: false });

  const onAuthChange = (user: User | null) => {
    qc.setQueryData(ME_KEY, user);
    // Orders and dashboard data belong to the previous user.
    qc.removeQueries({ queryKey: ['orders'] });
    qc.removeQueries({ queryKey: ['order'] });
    qc.removeQueries({ queryKey: ['reports'] });
    qc.removeQueries({ queryKey: ['users'] });
  };

  const login = useMutation({ mutationFn: (input: LoginInput) => api.login(input).then((r) => r.data), onSuccess: onAuthChange });
  const signup = useMutation({ mutationFn: (input: SignupInput) => api.signup(input).then((r) => r.data), onSuccess: onAuthChange });
  const logout = useMutation({ mutationFn: () => api.logout(), onSettled: () => onAuthChange(null) });

  const user = me.data ?? null;
  return {
    user,
    isLoading: me.isLoading,
    isStaff: isStaffRole(user?.role),
    isAdmin: user?.role === 'ADMIN',
    login,
    signup,
    logout,
  };
}
