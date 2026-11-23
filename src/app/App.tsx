import {QueryProvider} from './providers/QueryProvider';
import {AuthProvider,useAuth} from '../core/auth/AuthProvider';
import {LoginPage} from '../modules/auth/ui/LoginPage';
import {AdminApplication} from './AdminApplication';
function Application(){
 const {session,restoring,authMessage,handleLogin,signOut}=useAuth();
 // A stored refresh token is being exchanged: show a neutral state instead of flashing the login page.
 if(restoring)return <div className="kooma-api-loading" role="status" dir="rtl" style={{minHeight:'100vh',display:'grid',placeItems:'center'}}>جارٍ استعادة الجلسة...</div>;
 return session?<AdminApplication key={session.scope} session={session} signOut={signOut}/>:<LoginPage onLogin={handleLogin} message={authMessage}/>;
}
export default function App(){return <QueryProvider><AuthProvider><Application/></AuthProvider></QueryProvider>;}
