import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Trophy, Users, Calendar, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { League, Team, Division, Profile, formatDate } from './types';
import TeamsTab from './TeamsTab';
import MatchesTab from './MatchesTab';
import LeaderboardTab from './LeaderboardTab';
import LeagueSettingsForm from './LeagueSettingsForm';

const ManageLeague = () => {
  const { leagueId } = useParams<{ leagueId: string }>();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [league, setLeague] = useState<League | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('teams');

  useEffect(() => {
    if (!profile || (profile.role !== 'league_admin' && profile.role !== 'super_admin')) {
      toast({
        title: 'Access Denied',
        description: 'You do not have permission to manage leagues.',
        variant: 'destructive'
      });
      navigate('/');
      return;
    }

    fetchLeague();
    fetchTeams();
    fetchDivisions();
    fetchProfiles();
  }, [profile, leagueId]);

  const fetchLeague = async () => {
    if (!leagueId) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('leagues')
        .select('*')
        .eq('id', leagueId)
        .single();

      if (error) throw error;
      setLeague(data);
    } catch (error) {
      console.error('Error fetching league:', error);
      toast({
        title: 'Error',
        description: 'Failed to load league information.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchTeams = async () => {
    if (!leagueId) return;

    try {
      const { data: registrations, error: regError } = await supabase
        .from('league_registrations')
        .select(`
          id,
          team_id,
          division_id,
          status,
          team:teams (
            id,
            name,
            player1:profiles!teams_player1_id_fkey (id, full_name, email),
            player2:profiles!teams_player2_id_fkey (id, full_name, email)
          ),
          division:divisions (id, name)
        `)
        .eq('league_id', leagueId);

      if (regError) throw regError;

      // Transform the data to match our Team interface
      const transformedTeams = registrations?.map(reg => ({
        id: reg.team.id,
        name: reg.team.name,
        player1: reg.team.player1,
        player2: reg.team.player2,
        division: reg.division,
        registrations: [{
          id: reg.id,
          status: reg.status,
          team_id: reg.team_id,
          division_id: reg.division_id
        }]
      })) || [];

      setTeams(transformedTeams);
    } catch (error) {
      console.error('Error fetching teams:', error);
      toast({
        title: 'Error',
        description: 'Failed to load teams. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const fetchDivisions = async () => {
    if (!leagueId) return;

    try {
      const { data, error } = await supabase
        .from('divisions')
        .select('id, name, level')
        .eq('league_id', leagueId)
        .order('level');

      if (error) throw error;
      setDivisions(data || []);
    } catch (error) {
      console.error('Error fetching divisions:', error);
    }
  };

  const fetchProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .order('full_name');

      if (error) throw error;
      setProfiles(data || []);
    } catch (error) {
      console.error('Error fetching profiles:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">Loading league information...</p>
        </div>
      </div>
    );
  }

  if (!league) {
    return (
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-bold">League Not Found</h2>
        <p className="text-muted-foreground">
          The league you're looking for doesn't exist or you don't have permission to view it.
        </p>
        <Link to="/">
          <Button>Return to Home</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Link to="/leagues">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Leagues
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <Settings className="w-6 h-6 sm:w-8 sm:h-8" />
              Manage League
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Configure and manage {league.name}
            </p>
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">{league.name}</h3>
                {league.description && (
                  <p className="text-muted-foreground text-sm mt-1">
                    {league.description}
                  </p>
                )}
                <p className="text-sm text-muted-foreground mt-2">
                  Season: {formatDate(league.start_date)} - {formatDate(league.end_date)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-500" />
                <span className="text-sm font-medium">
                  {league.status?.toLowerCase() === 'active' ? 'Active Season' :
                    league.status?.toLowerCase() === 'upcoming' ? 'Upcoming Season' :
                      league.status?.toLowerCase() === 'draft' ? 'Draft Mode' :
                        'Season Ended'}
                </span>
                <span className="text-xs text-gray-500 ml-1">(Status: {league.status})</span>
                {league.status === 'draft' && (
                  <Badge className="ml-2 bg-yellow-100 text-yellow-800">Pending Approval</Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full max-w-md mx-auto">
          <TabsTrigger value="teams" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">Teams</span>
          </TabsTrigger>
          <TabsTrigger value="matches" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Matches</span>
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            <span className="hidden sm:inline">Standings</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </TabsTrigger>
        </TabsList>

        {/* Teams Tab */}
        <TabsContent value="teams" className="space-y-6">
          <TeamsTab 
            teams={teams}
            divisions={divisions}
            profiles={profiles}
            leagueId={leagueId}
            onRefresh={fetchTeams}
          />
        </TabsContent>

        {/* Matches Tab */}
        <TabsContent value="matches" className="space-y-6">
          <MatchesTab
            leagueId={leagueId}
            teams={teams}
            divisions={divisions}
          />
        </TabsContent>

        {/* Leaderboard Tab */}
        <TabsContent value="leaderboard" className="space-y-6">
          <LeaderboardTab leagueId={leagueId} />
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardContent>
              {league && (
                <LeagueSettingsForm league={league} leagueId={leagueId} onUpdate={fetchLeague} />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ManageLeague;