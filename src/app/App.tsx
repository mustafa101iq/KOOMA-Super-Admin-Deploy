import {QueryProvider} from './providers/QueryProvider';
import {AuthProvider,useAuth} from '../core/auth/AuthProvider';
import {LoginPage} from '../modules/auth/ui/LoginPage';
import {AdminApplication} from './AdminApplication';
function Application(){
 const {session,authMessage,handleLogin,signOut}=useAuth();
 return session?<AdminApplication key={session.scope} session={session} signOut={signOut}/>:<LoginPage onLogin={handleLogin} message={authMessage}/>;
}
export default function App(){return <QueryProvider><AuthProvider><Application/></AuthProvider></QueryProvider>;}
