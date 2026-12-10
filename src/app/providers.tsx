import { AppRouter } from '@/app/router'
import { ToastProvider } from '@/design-system'
import { isRequestTimeoutError } from '@/shared/api/types'
import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'

const queryClient: QueryClient = new QueryClient({
  // 변경 요청이 타임아웃되면 서버에서는 반영됐을 수 있다.
  // 화면 데이터를 다시 불러와 실제 상태(SoT)를 보여 주고, 같은 요청을 무심코 다시 보내지 않게 한다.
  mutationCache: new MutationCache({
    onError: (error) => {
      if (isRequestTimeoutError(error)) {
        void queryClient.invalidateQueries()
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
})

export function AppProviders({ children }: { children?: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>{children ?? <AppRouter />}</ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
