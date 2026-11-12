import {useState,type ReactNode} from 'react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
export function createQueryClient(){return new QueryClient({defaultOptions:{queries:{staleTime:30_000,gcTime:300_000,retry:false,refetchOnWindowFocus:false},mutations:{retry:false,gcTime:0}}});}
export function QueryProvider({children}:{children:ReactNode}){
 const [client]=useState(createQueryClient);
 return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
