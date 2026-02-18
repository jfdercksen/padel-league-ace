import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Users, Pencil, Trash2, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Team, Division, formatDate, formatDateForInput } from './types';

interface MatchesTabProps {
  leagueId: string | undefined;
  teams: Team[];
  divisions: Division[];
}

const MatchesTab = ({ leagueId, teams, divisions }: MatchesTabProps) => {
  const { toast } = useToast();

  // Match management state
  const [matches, setMatches] = useState<any[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [isCreateMatchDialogOpen, setIsCreateMatchDialogOpen] = useState(false);
  const [isEditMatchDialogOpen, setIsEditMatchDialogOpen] = useState(false);
  const [isDeleteMatchDialogOpen, setIsDeleteMatchDialogOpen] = useState(false);
  const [isGenerateMatchesDialogOpen, setIsGenerateMatchesDialogOpen] = useState(false);
  const [isBulkScheduleDialogOpen, setIsBulkScheduleDialogOpen] = useState(false);
  const [isClearMatchesDialogOpen, setIsClearMatchesDialogOpen] = useState(false);
  const [clearMatchesConfirmation, setClearMatchesConfirmation] = useState('');
  const [filteredTeams, setFilteredTeams] = useState<Team[]>([]);
  const [generatedMatches, setGeneratedMatches] = useState<any[]>([]);
  const [selectedMatchDivision, setSelectedMatchDivision] = useState<string>('all');
  const [filteredMatches, setFilteredMatches] = useState<any[]>([]);
  const [pendingMatches, setPendingMatches] = useState<any[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<any[]>([]);
  const [completedMatches, setCompletedMatches] = useState<any[]>([]);
  const [matchesActiveTab, setMatchesActiveTab] = useState('all');
  const [generateMatchesFormData, setGenerateMatchesFormData] = useState({
    divisionId: ''
  });
  const [bulkScheduleFormData, setBulkScheduleFormData] = useState({
    date: '',
    time: '',
    venue: '',
    status: 'pending'
  });
  const [matchFormData, setMatchFormData] = useState({
    divisionId: '',
    team1Id: '',
    team2Id: '',
    date: '',
    time: '',
    venue: '',
    status: 'pending'
  });
  const [editMatchFormData, setEditMatchFormData] = useState({
    divisionId: '',
    team1Id: '',
    team2Id: '',
    date: '',
    time: '',
    venue: '',
    status: ''
  });

  // Fetch matches when component mounts
  useEffect(() => {
    fetchMatches();
  }, [leagueId]);

  // Filter and categorize matches when matches data or division filter changes
  useEffect(() => {
    if (matches.length > 0) {
      // Filter matches by division if a specific division is selected
      let filtered = matches;
      if (selectedMatchDivision !== 'all') {
        filtered = matches.filter(match => match.division_id === selectedMatchDivision);
      }

      setFilteredMatches(filtered);

      // Categorize matches by status
      setPendingMatches(filtered.filter(match => match.status === 'pending'));
      setUpcomingMatches(filtered.filter(match => match.status === 'confirmed' && !match.team1_score && !match.team2_score));
      setCompletedMatches(filtered.filter(match => match.status === 'completed' || match.team1_score !== null || match.team2_score !== null));
    }
  }, [matches, selectedMatchDivision]);

  const fetchMatches = async () => {
    if (!leagueId) return;

    try {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          id,
          team1_id,
          team2_id,
          division_id,
          scheduled_date,
          scheduled_time,
          venue,
          status,
          team1:teams!matches_team1_id_fkey (id, name),
          team2:teams!matches_team2_id_fkey (id, name),
          division:divisions (id, name)
        `)
        .eq('league_id', leagueId)
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      setMatches(data || []);
    } catch (error) {
      console.error('Error fetching matches:', error);
      toast({
        title: 'Error',
        description: 'Failed to load matches. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleEditMatchClick = (match: any) => {
    setSelectedMatch(match);

    // Filter teams by the match's division
    const divisionTeams = teams.filter(team =>
      team.division?.id === match.division_id
    );
    setFilteredTeams(divisionTeams);

    setEditMatchFormData({
      divisionId: match.division_id || '',
      team1Id: match.team1_id || '',
      team2Id: match.team2_id || '',
      date: match.scheduled_date || '',
      time: match.scheduled_time || '',
      venue: match.venue || '',
      status: match.status || ''
    });

    setIsEditMatchDialogOpen(true);
  };

  const handleDeleteMatchClick = (match: any) => {
    setSelectedMatch(match);
    setIsDeleteMatchDialogOpen(true);
  };

  const handleCreateMatchSubmit = async () => {
    try {
      const { error } = await supabase
        .from('matches')
        .insert({
          league_id: leagueId,
          division_id: matchFormData.divisionId,
          team1_id: matchFormData.team1Id,
          team2_id: matchFormData.team2Id,
          scheduled_date: matchFormData.date,
          scheduled_time: matchFormData.time || null,
          venue: matchFormData.venue || null,
          status: matchFormData.status
        });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Match created successfully',
        variant: 'default'
      });

      // Reset form and refresh matches
      setMatchFormData({
        divisionId: '',
        team1Id: '',
        team2Id: '',
        date: '',
        time: '',
        venue: '',
        status: 'pending'
      });
      fetchMatches();
      setIsCreateMatchDialogOpen(false);
    } catch (error) {
      console.error('Error creating match:', error);
      toast({
        title: 'Error',
        description: 'Failed to create match. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleEditMatchSubmit = async () => {
    if (!selectedMatch) return;

    try {
      const { error } = await supabase
        .from('matches')
        .update({
          division_id: editMatchFormData.divisionId,
          team1_id: editMatchFormData.team1Id,
          team2_id: editMatchFormData.team2Id,
          scheduled_date: editMatchFormData.date,
          scheduled_time: editMatchFormData.time || null,
          venue: editMatchFormData.venue || null,
          status: editMatchFormData.status
        })
        .eq('id', selectedMatch.id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Match updated successfully',
        variant: 'default'
      });

      // Refresh matches list
      fetchMatches();
      setIsEditMatchDialogOpen(false);
    } catch (error) {
      console.error('Error updating match:', error);
      toast({
        title: 'Error',
        description: 'Failed to update match. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleDeleteMatchSubmit = async () => {
    if (!selectedMatch) return;

    try {
      const { error } = await supabase
        .from('matches')
        .delete()
        .eq('id', selectedMatch.id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Match deleted successfully',
        variant: 'default'
      });

      // Refresh matches list
      fetchMatches();
      setIsDeleteMatchDialogOpen(false);
    } catch (error) {
      console.error('Error deleting match:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete match. Please try again.',
        variant: 'destructive'
      });
    }
  };

  // Generate matches between all teams in a division
  const handleGenerateMatches = async () => {
    const divisionId = generateMatchesFormData.divisionId;
    if (!divisionId) return;

    try {
      // Get all teams in the selected division
      const divisionTeams = teams.filter(team => team.division?.id === divisionId);

      if (divisionTeams.length < 2) {
        toast({
          title: 'Not enough teams',
          description: 'You need at least 2 teams in this division to generate matches.',
          variant: 'destructive'
        });
        return;
      }

      // Generate all possible team pairings (round-robin tournament style)
      const generatedPairings = [];
      for (let i = 0; i < divisionTeams.length; i++) {
        for (let j = i + 1; j < divisionTeams.length; j++) {
          generatedPairings.push({
            team1Id: divisionTeams[i].id,
            team1Name: divisionTeams[i].name,
            team2Id: divisionTeams[j].id,
            team2Name: divisionTeams[j].name,
            divisionId: divisionId,
            divisionName: divisionTeams[i].division?.name || 'Unknown Division'
          });
        }
      }

      // Check if any of these matches already exist
      const existingMatches = matches.filter(match =>
        match.division_id === divisionId &&
        generatedPairings.some(pairing =>
          (pairing.team1Id === match.team1_id && pairing.team2Id === match.team2_id) ||
          (pairing.team1Id === match.team2_id && pairing.team2Id === match.team1_id)
        )
      );

      if (existingMatches.length > 0) {
        // Filter out pairings that already have matches
        const filteredPairings = generatedPairings.filter(pairing =>
          !existingMatches.some(match =>
            (pairing.team1Id === match.team1_id && pairing.team2Id === match.team2_id) ||
            (pairing.team1Id === match.team2_id && pairing.team2Id === match.team1_id)
          )
        );

        if (filteredPairings.length === 0) {
          toast({
            title: 'No new matches',
            description: 'All possible matches between teams in this division already exist.',
            variant: 'default'
          });
          setIsGenerateMatchesDialogOpen(false);
          return;
        }

        setGeneratedMatches(filteredPairings);
        toast({
          title: 'Matches Generated',
          description: `Generated ${filteredPairings.length} new matches. Some matches were skipped because they already exist.`,
          variant: 'default'
        });
      } else {
        setGeneratedMatches(generatedPairings);
        toast({
          title: 'Matches Generated',
          description: `Generated ${generatedPairings.length} matches between teams in this division.`,
          variant: 'default'
        });
      }

      // Close the generate dialog and open the bulk schedule dialog
      setIsGenerateMatchesDialogOpen(false);
      setIsBulkScheduleDialogOpen(true);
    } catch (error) {
      console.error('Error generating matches:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate matches. Please try again.',
        variant: 'destructive'
      });
    }
  };

  // Clear all matches and reset team statistics
  const handleClearAllMatches = async () => {
    if (clearMatchesConfirmation !== 'CLEAR ALL MATCHES') return;

    try {
      // Step 1: Delete all match confirmations for this league's matches
      console.log('Deleting match confirmations...');
      const { data: matchIds } = await supabase
        .from('matches')
        .select('id')
        .eq('league_id', leagueId);

      if (matchIds && matchIds.length > 0) {
        const ids = matchIds.map(m => m.id);
        const { error: confirmationError } = await supabase
          .from('match_confirmations')
          .delete()
          .in('match_id', ids);

        if (confirmationError) {
          console.error('Error deleting match confirmations:', confirmationError);
        }
      }

      // Step 2: Delete all matches in this league
      console.log('Deleting all matches...');
      const { error: matchError } = await supabase
        .from('matches')
        .delete()
        .eq('league_id', leagueId);

      if (matchError) throw matchError;

      // Step 3: Reset all team statistics in this league
      console.log('Resetting team statistics...');
      const { error: statsError } = await supabase
        .from('league_registrations')
        .update({
          points: 0,
          bonus_points: 0,
          matches_played: 0,
          matches_won: 0
        })
        .eq('league_id', leagueId);

      if (statsError) throw statsError;

      toast({
        title: 'Success',
        description: 'All matches have been cleared and team statistics have been reset.',
        variant: 'default'
      });

      // Reset and close dialog
      setClearMatchesConfirmation('');
      setIsClearMatchesDialogOpen(false);

      // Refresh matches list
      fetchMatches();
    } catch (error) {
      console.error('Error clearing matches:', error);
      toast({
        title: 'Error',
        description: 'Failed to clear matches. Please try again.',
        variant: 'destructive'
      });
    }
  };

  // Schedule all generated matches with the same date, time, and venue
  const handleBulkScheduleSubmit = async () => {
    if (generatedMatches.length === 0 || !bulkScheduleFormData.date) return;

    try {
      // Prepare the matches for insertion
      const matchesToInsert = generatedMatches.map(match => ({
        league_id: leagueId,
        division_id: match.divisionId,
        team1_id: match.team1Id,
        team2_id: match.team2Id,
        scheduled_date: bulkScheduleFormData.date,
        scheduled_time: bulkScheduleFormData.time || null,
        venue: bulkScheduleFormData.venue || null,
        status: 'pending', // Always set to pending for player approval
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));

      // Insert all matches at once and get the inserted records
      const { data: insertedMatches, error } = await supabase
        .from('matches')
        .insert(matchesToInsert)
        .select();

      if (error) throw error;

      // Create match confirmations for each team in each match
      if (insertedMatches && insertedMatches.length > 0) {
        console.log('Creating match confirmations for inserted matches:', insertedMatches);

        // Prepare confirmations for all teams
        const confirmations = [];
        for (const match of insertedMatches) {
          // Add confirmation for team 1
          confirmations.push({
            match_id: match.id,
            team_id: match.team1_id,
            status: 'pending',
            created_at: new Date().toISOString()
          });

          // Add confirmation for team 2
          confirmations.push({
            match_id: match.id,
            team_id: match.team2_id,
            status: 'pending',
            created_at: new Date().toISOString()
          });
        }

        // Insert all confirmations
        const { error: confirmationError } = await supabase
          .from('match_confirmations')
          .insert(confirmations);

        if (confirmationError) {
          console.error('Error creating match confirmations:', confirmationError);
          toast({
            title: 'Warning',
            description: 'Matches created but player confirmations may not have been set up correctly.',
            variant: 'destructive'
          });
        } else {
          console.log('✅ Successfully created match confirmations for all teams');
        }
      }

      toast({
        title: 'Success',
        description: `${matchesToInsert.length} matches have been scheduled and are pending player approval.`,
        variant: 'default'
      });

      // Reset and close dialog
      setGeneratedMatches([]);
      setBulkScheduleFormData({
        date: '',
        time: '',
        venue: '',
        status: 'pending'
      });
      setIsBulkScheduleDialogOpen(false);

      // Refresh matches list
      fetchMatches();
    } catch (error) {
      console.error('Error scheduling matches:', error);
      toast({
        title: 'Error',
        description: 'Failed to schedule matches. Please try again.',
        variant: 'destructive'
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Match Management
        </CardTitle>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <Button
            onClick={() => setIsCreateMatchDialogOpen(true)}
            className="bg-green-600 hover:bg-green-700 flex-1 sm:flex-none"
          >
            <Calendar className="w-4 h-4 mr-2" />
            <span className="whitespace-nowrap">Create Match</span>
          </Button>
          <Button
            onClick={() => setIsGenerateMatchesDialogOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 flex-1 sm:flex-none"
          >
            <Users className="w-4 h-4 mr-2" />
            <span className="whitespace-nowrap sm:inline">Generate Matches</span>
          </Button>
          <Button
            onClick={() => setIsClearMatchesDialogOpen(true)}
            className="bg-red-600 hover:bg-red-700 flex-1 sm:flex-none"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            <span className="whitespace-nowrap">Clear All</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {matches.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No Matches Yet</h3>
            <p className="text-muted-foreground mb-6">
              Create matches between teams to get started.
            </p>
            <Button onClick={() => setIsCreateMatchDialogOpen(true)}>
              <Calendar className="w-4 h-4 mr-2" />
              Create First Match
            </Button>
          </div>
        ) : (
          <div>
            {/* Division Filter */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-4 gap-3">
              <div className="text-sm font-medium">
                {filteredMatches.length} {filteredMatches.length === 1 ? 'match' : 'matches'} found
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="divisionFilter" className="text-sm whitespace-nowrap">
                  Filter by Division:
                </Label>
                <Select
                  value={selectedMatchDivision}
                  onValueChange={setSelectedMatchDivision}
                >
                  <SelectTrigger id="divisionFilter" className="w-full sm:w-[180px]">
                    <SelectValue placeholder="All Divisions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Divisions</SelectItem>
                    {divisions.map((division) => (
                      <SelectItem key={division.id} value={division.id}>
                        {division.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Match Status Tabs */}
            <Tabs value={matchesActiveTab} onValueChange={setMatchesActiveTab} className="mb-6">
              <TabsList className="grid grid-cols-4 w-full max-w-md mb-4">
                <TabsTrigger value="all">
                  All
                  <Badge variant="secondary" className="ml-2">{filteredMatches.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="pending">
                  Pending
                  <Badge variant="secondary" className="ml-2">{pendingMatches.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="upcoming">
                  Upcoming
                  <Badge variant="secondary" className="ml-2">{upcomingMatches.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="completed">
                  Completed
                  <Badge variant="secondary" className="ml-2">{completedMatches.length}</Badge>
                </TabsTrigger>
              </TabsList>

              {/* All Matches Tab */}
              <TabsContent value="all">
                {/* Mobile view (card-based layout) */}
                <div className="grid gap-4 md:hidden">
                  {filteredMatches.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      No matches found
                    </div>
                  ) : (
                    filteredMatches.map((match) => (
                      <div key={match.id} className="bg-card border rounded-lg p-4 shadow-sm">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-medium">{match.team1?.name} vs {match.team2?.name}</h4>
                            <div className="text-xs text-muted-foreground mt-1">
                              {match.division?.name}
                            </div>
                          </div>
                          <Badge
                            variant={
                              match.status === 'scheduled' ? 'default' :
                                match.status === 'completed' ? 'secondary' :
                                  match.status === 'pending' ? 'destructive' : 'outline'
                            }
                            className="capitalize"
                          >
                            {match.status}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                          <div>
                            <span className="text-muted-foreground">Date:</span>
                            <div>{formatDate(match.scheduled_date)}</div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Time:</span>
                            <div>{match.scheduled_time || 'Not set'}</div>
                          </div>
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Venue:</span>
                            <div>{match.venue || 'Not set'}</div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditMatchClick(match)}
                          >
                            <Pencil className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteMatchClick(match)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop view (table layout) */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Teams</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Venue</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredMatches.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4">
                            No matches found
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredMatches.map((match) => (
                          <TableRow key={match.id}>
                            <TableCell>
                              <div className="font-medium">{match.team1?.name} vs {match.team2?.name}</div>
                              <div className="text-xs text-muted-foreground mt-1">
                                {match.division?.name}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>{formatDate(match.scheduled_date)}</div>
                              {match.scheduled_time && (
                                <div className="text-xs text-muted-foreground">{match.scheduled_time}</div>
                              )}
                            </TableCell>
                            <TableCell>
                              {match.venue || <span className="text-muted-foreground text-sm">Not set</span>}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  match.status === 'scheduled' ? 'default' :
                                    match.status === 'completed' ? 'secondary' :
                                      match.status === 'pending' ? 'destructive' : 'outline'
                                }
                                className="capitalize"
                              >
                                {match.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditMatchClick(match)}
                                >
                                  <Pencil className="w-4 h-4" />
                                  <span className="sr-only">Edit</span>
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeleteMatchClick(match)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span className="sr-only">Delete</span>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              {/* Pending Matches Tab */}
              <TabsContent value="pending">
                {/* Mobile view (card-based layout) */}
                <div className="grid gap-4 md:hidden">
                  {pendingMatches.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      No pending matches found
                    </div>
                  ) : (
                    pendingMatches.map((match) => (
                      <div key={match.id} className="bg-card border rounded-lg p-4 shadow-sm border-l-4 border-l-destructive">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-medium">{match.team1?.name} vs {match.team2?.name}</h4>
                            <div className="text-xs text-muted-foreground mt-1">
                              {match.division?.name}
                            </div>
                          </div>
                          <Badge variant="destructive" className="capitalize">
                            {match.status}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                          <div>
                            <span className="text-muted-foreground">Date:</span>
                            <div>{formatDate(match.scheduled_date)}</div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Time:</span>
                            <div>{match.scheduled_time || 'Not set'}</div>
                          </div>
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Venue:</span>
                            <div>{match.venue || 'Not set'}</div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditMatchClick(match)}
                          >
                            <Pencil className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteMatchClick(match)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop view (table layout) */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Teams</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Venue</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingMatches.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4">
                            No pending matches found
                          </TableCell>
                        </TableRow>
                      ) : (
                        pendingMatches.map((match) => (
                          <TableRow key={match.id}>
                            <TableCell>
                              <div className="font-medium">{match.team1?.name} vs {match.team2?.name}</div>
                              <div className="text-xs text-muted-foreground mt-1">
                                {match.division?.name}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>{formatDate(match.scheduled_date)}</div>
                              {match.scheduled_time && (
                                <div className="text-xs text-muted-foreground">{match.scheduled_time}</div>
                              )}
                            </TableCell>
                            <TableCell>
                              {match.venue || <span className="text-muted-foreground text-sm">Not set</span>}
                            </TableCell>
                            <TableCell>
                              <Badge variant="destructive" className="capitalize">
                                {match.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditMatchClick(match)}
                                >
                                  <Pencil className="w-4 h-4" />
                                  <span className="sr-only">Edit</span>
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeleteMatchClick(match)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span className="sr-only">Delete</span>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              {/* Upcoming Matches Tab */}
              <TabsContent value="upcoming">
                {/* Mobile view (card-based layout) */}
                <div className="grid gap-4 md:hidden">
                  {upcomingMatches.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      No upcoming matches found
                    </div>
                  ) : (
                    upcomingMatches.map((match) => (
                      <div key={match.id} className="bg-card border rounded-lg p-4 shadow-sm border-l-4 border-l-blue-500">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-medium">{match.team1?.name} vs {match.team2?.name}</h4>
                            <div className="text-xs text-muted-foreground mt-1">
                              {match.division?.name}
                            </div>
                          </div>
                          <Badge variant="default" className="capitalize">
                            {match.status}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                          <div>
                            <span className="text-muted-foreground">Date:</span>
                            <div>{formatDate(match.scheduled_date)}</div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Time:</span>
                            <div>{match.scheduled_time || 'Not set'}</div>
                          </div>
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Venue:</span>
                            <div>{match.venue || 'Not set'}</div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditMatchClick(match)}
                          >
                            <Pencil className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteMatchClick(match)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop view (table layout) */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Teams</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Venue</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {upcomingMatches.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4">
                            No upcoming matches found
                          </TableCell>
                        </TableRow>
                      ) : (
                        upcomingMatches.map((match) => (
                          <TableRow key={match.id}>
                            <TableCell>
                              <div className="font-medium">{match.team1?.name} vs {match.team2?.name}</div>
                              <div className="text-xs text-muted-foreground mt-1">
                                {match.division?.name}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>{formatDate(match.scheduled_date)}</div>
                              {match.scheduled_time && (
                                <div className="text-xs text-muted-foreground">{match.scheduled_time}</div>
                              )}
                            </TableCell>
                            <TableCell>
                              {match.venue || <span className="text-muted-foreground text-sm">Not set</span>}
                            </TableCell>
                            <TableCell>
                              <Badge variant="default" className="capitalize">
                                {match.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditMatchClick(match)}
                                >
                                  <Pencil className="w-4 h-4" />
                                  <span className="sr-only">Edit</span>
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeleteMatchClick(match)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span className="sr-only">Delete</span>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              {/* Completed Matches Tab */}
              <TabsContent value="completed">
                {/* Mobile view (card-based layout) */}
                <div className="grid gap-4 md:hidden">
                  {completedMatches.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      No completed matches found
                    </div>
                  ) : (
                    completedMatches.map((match) => (
                      <div key={match.id} className="bg-card border rounded-lg p-4 shadow-sm border-l-4 border-l-green-500">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-medium">{match.team1?.name} vs {match.team2?.name}</h4>
                            <div className="text-xs text-muted-foreground mt-1">
                              {match.division?.name}
                            </div>
                          </div>
                          <Badge variant="secondary" className="capitalize">
                            {match.status}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                          <div>
                            <span className="text-muted-foreground">Date:</span>
                            <div>{formatDate(match.scheduled_date)}</div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Time:</span>
                            <div>{match.scheduled_time || 'Not set'}</div>
                          </div>
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Venue:</span>
                            <div>{match.venue || 'Not set'}</div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditMatchClick(match)}
                          >
                            <Pencil className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteMatchClick(match)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop view (table layout) */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Teams</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Venue</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {completedMatches.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4">
                            No completed matches found
                          </TableCell>
                        </TableRow>
                      ) : (
                        completedMatches.map((match) => (
                          <TableRow key={match.id}>
                            <TableCell>
                              <div className="font-medium">{match.team1?.name} vs {match.team2?.name}</div>
                              <div className="text-xs text-muted-foreground mt-1">
                                {match.division?.name}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>{formatDate(match.scheduled_date)}</div>
                              {match.scheduled_time && (
                                <div className="text-xs text-muted-foreground">{match.scheduled_time}</div>
                              )}
                            </TableCell>
                            <TableCell>
                              {match.venue || <span className="text-muted-foreground text-sm">Not set</span>}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="capitalize">
                                {match.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditMatchClick(match)}
                                >
                                  <Pencil className="w-4 h-4" />
                                  <span className="sr-only">Edit</span>
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeleteMatchClick(match)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span className="sr-only">Delete</span>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* Create Match Dialog */}
        <Dialog open={isCreateMatchDialogOpen} onOpenChange={setIsCreateMatchDialogOpen}>
          <DialogContent 
            className="sm:max-w-md"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>Create New Match</DialogTitle>
              <DialogDescription>
                Schedule a match between two teams.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="division">Division</Label>
                <Select
                  value={matchFormData.divisionId}
                  onValueChange={(value) => {
                    setMatchFormData({
                      ...matchFormData,
                      divisionId: value,
                      team1Id: '',
                      team2Id: ''
                    });
                    // Filter teams by selected division
                    const divisionTeams = teams.filter(team =>
                      team.division?.id === value
                    );
                    setFilteredTeams(divisionTeams);
                  }}
                >
                  <SelectTrigger id="division">
                    <SelectValue placeholder="Select division" />
                  </SelectTrigger>
                  <SelectContent>
                    {divisions.map((division) => (
                      <SelectItem key={division.id} value={division.id}>
                        {division.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="team1">Team 1</Label>
                <Select
                  value={matchFormData.team1Id}
                  onValueChange={(value) => setMatchFormData({ ...matchFormData, team1Id: value })}
                  disabled={!matchFormData.divisionId}
                >
                  <SelectTrigger id="team1">
                    <SelectValue placeholder="Select team 1" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredTeams.map((team) => (
                      <SelectItem
                        key={team.id}
                        value={team.id}
                        disabled={team.id === matchFormData.team2Id}
                      >
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="team2">Team 2</Label>
                <Select
                  value={matchFormData.team2Id}
                  onValueChange={(value) => setMatchFormData({ ...matchFormData, team2Id: value })}
                  disabled={!matchFormData.divisionId}
                >
                  <SelectTrigger id="team2">
                    <SelectValue placeholder="Select team 2" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredTeams.map((team) => (
                      <SelectItem
                        key={team.id}
                        value={team.id}
                        disabled={team.id === matchFormData.team1Id}
                      >
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={formatDateForInput(matchFormData.date)}
                  onChange={(e) => setMatchFormData({ ...matchFormData, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Time (Optional)</Label>
                <Input
                  id="time"
                  type="time"
                  value={matchFormData.time}
                  onChange={(e) => setMatchFormData({ ...matchFormData, time: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="venue">Venue (Optional)</Label>
                <Input
                  id="venue"
                  value={matchFormData.venue}
                  onChange={(e) => setMatchFormData({ ...matchFormData, venue: e.target.value })}
                  placeholder="Enter venue"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={matchFormData.status}
                  onValueChange={(value) => setMatchFormData({ ...matchFormData, status: value })}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending Approval</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateMatchDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateMatchSubmit}
                disabled={!matchFormData.team1Id || !matchFormData.team2Id || !matchFormData.date || !matchFormData.status}
              >
                Create Match
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Match Dialog */}
        <Dialog open={isEditMatchDialogOpen} onOpenChange={setIsEditMatchDialogOpen}>
          <DialogContent 
            className="sm:max-w-md"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>Edit Match</DialogTitle>
              <DialogDescription>
                Update match details and schedule.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-division">Division</Label>
                <Select
                  value={editMatchFormData.divisionId}
                  onValueChange={(value) => {
                    setEditMatchFormData({
                      ...editMatchFormData,
                      divisionId: value,
                      team1Id: '',
                      team2Id: ''
                    });
                    // Filter teams by selected division
                    const divisionTeams = teams.filter(team =>
                      team.division?.id === value
                    );
                    setFilteredTeams(divisionTeams);
                  }}
                >
                  <SelectTrigger id="edit-division">
                    <SelectValue placeholder="Select division" />
                  </SelectTrigger>
                  <SelectContent>
                    {divisions.map((division) => (
                      <SelectItem key={division.id} value={division.id}>
                        {division.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-team1">Team 1</Label>
                <Select
                  value={editMatchFormData.team1Id}
                  onValueChange={(value) => setEditMatchFormData({ ...editMatchFormData, team1Id: value })}
                >
                  <SelectTrigger id="edit-team1">
                    <SelectValue placeholder="Select team 1" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredTeams.map((team) => (
                      <SelectItem
                        key={team.id}
                        value={team.id}
                        disabled={team.id === editMatchFormData.team2Id}
                      >
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-team2">Team 2</Label>
                <Select
                  value={editMatchFormData.team2Id}
                  onValueChange={(value) => setEditMatchFormData({ ...editMatchFormData, team2Id: value })}
                >
                  <SelectTrigger id="edit-team2">
                    <SelectValue placeholder="Select team 2" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredTeams.map((team) => (
                      <SelectItem
                        key={team.id}
                        value={team.id}
                        disabled={team.id === editMatchFormData.team1Id}
                      >
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-date">Date</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={formatDateForInput(editMatchFormData.date)}
                  onChange={(e) => setEditMatchFormData({ ...editMatchFormData, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-time">Time (Optional)</Label>
                <Input
                  id="edit-time"
                  type="time"
                  value={editMatchFormData.time}
                  onChange={(e) => setEditMatchFormData({ ...editMatchFormData, time: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-venue">Venue (Optional)</Label>
                <Input
                  id="edit-venue"
                  value={editMatchFormData.venue}
                  onChange={(e) => setEditMatchFormData({ ...editMatchFormData, venue: e.target.value })}
                  placeholder="Enter venue"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select
                  value={editMatchFormData.status}
                  onValueChange={(value) => setEditMatchFormData({ ...editMatchFormData, status: value })}
                >
                  <SelectTrigger id="edit-status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending Approval</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditMatchDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleEditMatchSubmit}
                disabled={!editMatchFormData.team1Id || !editMatchFormData.team2Id || !editMatchFormData.date || !editMatchFormData.status}
              >
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Match Dialog */}
        <Dialog open={isDeleteMatchDialogOpen} onOpenChange={setIsDeleteMatchDialogOpen}>
          <DialogContent 
            className="sm:max-w-md"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle className="w-5 h-5" />
                Delete Match
              </DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete the match.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              {selectedMatch && (
                <div className="space-y-2 border rounded-md p-4">
                  <div className="font-medium">{selectedMatch.team1?.name} vs {selectedMatch.team2?.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {formatDate(selectedMatch.scheduled_date)}
                    {selectedMatch.scheduled_time && ` at ${selectedMatch.scheduled_time}`}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Status: <span className="capitalize">{selectedMatch.status}</span>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteMatchDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteMatchSubmit}
              >
                Delete Match
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Generate Division Matches Dialog */}
        <Dialog open={isGenerateMatchesDialogOpen} onOpenChange={setIsGenerateMatchesDialogOpen}>
          <DialogContent 
            className="sm:max-w-md"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>Generate Division Matches</DialogTitle>
              <DialogDescription>
                Automatically create matches between all teams in a division.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="generate-division">Select Division</Label>
                <Select
                  value={generateMatchesFormData.divisionId}
                  onValueChange={(value) => setGenerateMatchesFormData({ divisionId: value })}
                >
                  <SelectTrigger id="generate-division">
                    <SelectValue placeholder="Select division" />
                  </SelectTrigger>
                  <SelectContent>
                    {divisions.map((division) => (
                      <SelectItem key={division.id} value={division.id}>
                        {division.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-blue-50 p-4 rounded-md">
                <h4 className="font-medium text-blue-800 mb-2">How this works:</h4>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal pl-4">
                  <li>Select a division to generate matches between all teams</li>
                  <li>Review the generated matches</li>
                  <li>Set schedule details (date, time, venue) for all matches</li>
                  <li>Players will receive these matches as "pending" for approval</li>
                </ol>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsGenerateMatchesDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleGenerateMatches}
                disabled={!generateMatchesFormData.divisionId}
              >
                Generate Matches
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Clear All Matches Dialog */}
        <Dialog open={isClearMatchesDialogOpen} onOpenChange={setIsClearMatchesDialogOpen}>
          <DialogContent 
            className="sm:max-w-md"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle className="w-5 h-5" />
                Clear All Matches
              </DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete all matches in this league
                and reset all team statistics to zero.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="bg-red-50 p-4 rounded-md">
                <h4 className="font-medium text-red-800 mb-2">Warning:</h4>
                <ul className="text-sm text-red-700 space-y-1 list-disc pl-4">
                  <li>All matches will be permanently deleted</li>
                  <li>All team statistics will be reset to zero</li>
                  <li>All match confirmations will be deleted</li>
                  <li>This action cannot be reversed</li>
                </ul>
              </div>
              <div className="space-y-2">
                <Label htmlFor="clear-confirmation" className="text-destructive">
                  Type <span className="font-semibold">CLEAR ALL MATCHES</span> to confirm
                </Label>
                <Input
                  id="clear-confirmation"
                  value={clearMatchesConfirmation}
                  onChange={(e) => setClearMatchesConfirmation(e.target.value)}
                  placeholder="Type CLEAR ALL MATCHES to confirm"
                  className="border-destructive"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsClearMatchesDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleClearAllMatches}
                disabled={clearMatchesConfirmation !== 'CLEAR ALL MATCHES'}
              >
                Clear All Matches
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bulk Schedule Dialog */}
        <Dialog open={isBulkScheduleDialogOpen} onOpenChange={setIsBulkScheduleDialogOpen}>
          <DialogContent 
            className="sm:max-w-lg"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>Schedule Generated Matches</DialogTitle>
              <DialogDescription>
                Set date, time, and venue for {generatedMatches.length} matches.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="bulk-date">Date</Label>
                <Input
                  id="bulk-date"
                  type="date"
                  value={formatDateForInput(bulkScheduleFormData.date)}
                  onChange={(e) => setBulkScheduleFormData({ ...bulkScheduleFormData, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bulk-time">Time (Optional)</Label>
                <Input
                  id="bulk-time"
                  type="time"
                  value={bulkScheduleFormData.time}
                  onChange={(e) => setBulkScheduleFormData({ ...bulkScheduleFormData, time: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bulk-venue">Venue (Optional)</Label>
                <Input
                  id="bulk-venue"
                  value={bulkScheduleFormData.venue}
                  onChange={(e) => setBulkScheduleFormData({ ...bulkScheduleFormData, venue: e.target.value })}
                  placeholder="Enter venue"
                />
              </div>

              <div className="border rounded-md p-4 max-h-60 overflow-y-auto">
                <h4 className="font-medium mb-2">Generated Matches:</h4>
                <ul className="space-y-2">
                  {generatedMatches.map((match, index) => (
                    <li key={index} className="text-sm border-b pb-2">
                      {match.team1Name} vs {match.team2Name}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsBulkScheduleDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleBulkScheduleSubmit}
                disabled={!bulkScheduleFormData.date}
              >
                Schedule All Matches
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default MatchesTab;