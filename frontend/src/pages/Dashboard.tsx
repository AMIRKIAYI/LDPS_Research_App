import { useAuth } from '../auth/AuthContext';
import ResearcherDashboard from './dashboards/ResearcherDashboard';
import HeadteacherDashboard from './dashboards/HeadteacherDashboard';
import TeacherDashboard from './dashboards/TeacherDashboard';
import CountyOfficerDashboard from './dashboards/CountyOfficerDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;

  switch (user.role) {
    case 'RESEARCHER':     return <ResearcherDashboard />;
    case 'HEADTEACHER':    return <HeadteacherDashboard />;
    case 'TEACHER':        return <TeacherDashboard />;
    case 'COUNTY_OFFICER': return <CountyOfficerDashboard />;
    default:               return <div>Unknown role</div>;
  }
}