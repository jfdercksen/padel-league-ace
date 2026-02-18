import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Users, Pencil, Trash2, UserPlus, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Team, Division, Profile } from './types';

interface TeamsTabProps {
  teams: Team[];
  divisions: Division[];
  profiles: Profile[];
  leagueId: string | undefined;
  onRefresh: () => void;
}

const TeamsTab = ({ teams, divisions, profiles, leagueId, onRefresh }: TeamsTabProps) => {
  const { toast } = useToast();
  
  // Team management state
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    player1Id: '',
    player2Id: '',
    divisionId: ''
  });
  const [addFormData, setAddFormData] = useState({
    name: '',
    player1Id: '',
    player2Id: '',
    divisionId: ''
  });
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [removingTeamId, setRemovingTeamId] = useState<string | null>(null);

  const handleRemoveTeamFromLeague = async (teamId: string, teamName: string) => {
    if (!leagueId) return;

    if (!confirm(`Are you sure you want to remove "${teamName}" from this league? This will delete their registration and statistics.`)) {
      return;
    }

    setRemovingTeamId(teamId);

    try {
      // Delete the league registration for this team and league
      const { error } = await supabase
        .from('league_registrations')
        .delete()
        .eq('team_id', teamId)
        .eq('league_id', leagueId);

      if (error) throw error;

      toast({
        title: 'Team Removed',
        description: `${teamName} has been removed from the league.`,
        variant: 'default'
      });

      onRefresh();
    } catch (error: any) {
      console.error('Error removing team:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to remove team from league',
        variant: 'destructive'
      });
    } finally {
      setRemovingTeamId(null);
    }
  };

  const handleEditClick = (team: Team) => {
    setSelectedTeam(team);
    setEditFormData({
      name: team.name,
      player1Id: team.player1.id,
      player2Id: team.player2?.id || 'none',
      divisionId: team.division?.id || ''
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteClick = (team: Team) => {
    setSelectedTeam(team);
    setDeleteConfirmation('');
    setIsDeleteDialogOpen(true);
  };

  const handleAddClick = () => {
    setAddFormData({
      name: '',
      player1Id: '',
      player2Id: 'none',
      divisionId: ''
    });
    setIsAddDialogOpen(true);
  };

  const handleEditSubmit = async () => {
    if (!selectedTeam) return;

    try {
      // Update team name and players
      const { error: teamError } = await supabase
        .from('teams')
        .update({
          name: editFormData.name,
          player1_id: editFormData.player1Id,
          player2_id: editFormData.player2Id === "none" ? null : editFormData.player2Id || null
        })
        .eq('id', selectedTeam.id);

      if (teamError) throw teamError;

      // Update division in league_registrations
      const { error: regError } = await supabase
        .from('league_registrations')
        .update({
          division_id: editFormData.divisionId
        })
        .eq('team_id', selectedTeam.id)
        .eq('league_id', leagueId);

      if (regError) throw regError;

      toast({
        title: 'Success',
        description: 'Team updated successfully',
        variant: 'default'
      });

      // Refresh teams list
      onRefresh();
      setIsEditDialogOpen(false);
    } catch (error) {
      console.error('Error updating team:', error);
      toast({
        title: 'Error',
        description: 'Failed to update team. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleDeleteSubmit = async () => {
    if (!selectedTeam || deleteConfirmation !== selectedTeam.name) return;

    try {
      // First, delete the team from league_registrations
      const { error: regError } = await supabase
        .from('league_registrations')
        .delete()
        .eq('team_id', selectedTeam.id)
        .eq('league_id', leagueId);

      if (regError) throw regError;

      // Then, delete the team itself
      const { error: teamError } = await supabase
        .from('teams')
        .delete()
        .eq('id', selectedTeam.id);

      if (teamError) throw teamError;

      toast({
        title: 'Success',
        description: 'Team deleted successfully',
        variant: 'default'
      });

      // Refresh teams list
      onRefresh();
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error('Error deleting team:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete team. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleAddSubmit = async () => {
    try {
      // First, create the team
      const { data: newTeam, error: teamError } = await supabase
        .from('teams')
        .insert({
          name: addFormData.name,
          player1_id: addFormData.player1Id,
          player2_id: addFormData.player2Id === "none" ? null : addFormData.player2Id || null
        })
        .select('id')
        .single();

      if (teamError) throw teamError;

      // Then, register the team in the league
      const { error: regError } = await supabase
        .from('league_registrations')
        .insert({
          league_id: leagueId,
          team_id: newTeam.id,
          division_id: addFormData.divisionId,
          points: 0,
          matches_played: 0,
          matches_won: 0
        });

      if (regError) throw regError;

      toast({
        title: 'Success',
        description: 'Team added successfully',
        variant: 'default'
      });

      // Refresh teams list
      onRefresh();
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error('Error adding team:', error);
      toast({
        title: 'Error',
        description: 'Failed to add team. Please try again.',
        variant: 'destructive'
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5" />
          Team Management
        </CardTitle>
        <Button onClick={handleAddClick} className="bg-green-600 hover:bg-green-700">
          <UserPlus className="w-4 h-4 mr-2" />
          Add Team
        </Button>
      </CardHeader>
      <CardContent>
        {teams.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No Teams Yet</h3>
            <p className="text-muted-foreground mb-6">
              Add teams to this league to get started.
            </p>
            <Button onClick={handleAddClick}>
              <UserPlus className="w-4 h-4 mr-2" />
              Add First Team
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Team Name</TableHead>
                  <TableHead>Players</TableHead>
                  <TableHead>Division</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teams.map((team) => {
                  // Get registration status from team data
                  const registration = team.registrations && team.registrations[0];
                  const status = registration ? registration.status : 'approved';
                  const isPending = status === 'pending';

                  return (
                    <TableRow key={team.id} className={isPending ? "bg-yellow-50" : ""}>
                      <TableCell className="font-medium">{team.name}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div>{team.player1.full_name}</div>
                          {team.player2 && <div>{team.player2.full_name}</div>}
                        </div>
                      </TableCell>
                      <TableCell>
                        {team.division ? (
                          <Badge variant="outline">{team.division.name}</Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">Not assigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isPending ? (
                          <Badge variant="secondary">Waiting for approval</Badge>
                        ) : (
                          <Badge variant="default">Approved</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {isPending && (
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="bg-green-50 text-green-700 hover:bg-green-100 hover:text-green-800"
                                onClick={async () => {
                                  try {
                                    // Update the registration status to approved
                                    // First, get the registration ID
                                    const registration = team.registrations && team.registrations[0];
                                    if (!registration) {
                                      throw new Error("Registration not found");
                                    }

                                    const { error } = await supabase
                                      .from('league_registrations')
                                      .update({ status: 'approved' })
                                      .eq('id', registration.id);

                                    if (error) throw error;

                                    toast({
                                      title: "Team Approved",
                                      description: `${team.name} has been approved to join the league.`,
                                      variant: "default"
                                    });

                                    onRefresh();
                                  } catch (error) {
                                    console.error('Error approving team:', error);
                                    toast({
                                      title: "Error",
                                      description: "Failed to approve team. Please try again.",
                                      variant: "destructive"
                                    });
                                  }
                                }}
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                            </div>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(team)}
                          >
                            <Pencil className="w-4 h-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => handleRemoveTeamFromLeague(team.id, team.name)}
                            disabled={removingTeamId === team.id}
                          >
                            {removingTeamId === team.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <Trash2 className="w-4 h-4 mr-1" />
                                Remove
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteClick(team)}
                          >
                            <Trash2 className="w-4 h-4" />
                            <span className="sr-only">Delete</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Edit Team Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent 
            className="sm:max-w-md"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>Edit Team</DialogTitle>
              <DialogDescription>
                Update team information and division assignment.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="team-name">Team Name</Label>
                <Input
                  id="team-name"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  placeholder="Enter team name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="player1">Player 1</Label>
                <Select
                  value={editFormData.player1Id}
                  onValueChange={(value) => setEditFormData({ ...editFormData, player1Id: value })}
                >
                  <SelectTrigger id="player1">
                    <SelectValue placeholder="Select player 1" />
                  </SelectTrigger>
                  <SelectContent>
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        {profile.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="player2">Player 2 (Optional)</Label>
                <Select
                  value={editFormData.player2Id}
                  onValueChange={(value) => setEditFormData({ ...editFormData, player2Id: value })}
                >
                  <SelectTrigger id="player2">
                    <SelectValue placeholder="Select player 2 (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        {profile.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="division">Division</Label>
                <Select
                  value={editFormData.divisionId}
                  onValueChange={(value) => setEditFormData({ ...editFormData, divisionId: value })}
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
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleEditSubmit}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Team Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent 
            className="sm:max-w-md"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle className="w-5 h-5" />
                Delete Team
              </DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete the team
                and remove all associated data.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="confirm" className="text-destructive">
                  Type <span className="font-semibold">{selectedTeam?.name}</span> to confirm
                </Label>
                <Input
                  id="confirm"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  placeholder={`Type "${selectedTeam?.name}" to confirm`}
                  className="border-destructive"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteSubmit}
                disabled={deleteConfirmation !== selectedTeam?.name}
              >
                Delete Team
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Team Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent 
            className="sm:max-w-md"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>Add New Team</DialogTitle>
              <DialogDescription>
                Create a new team and assign it to a division.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="new-team-name">Team Name</Label>
                <Input
                  id="new-team-name"
                  value={addFormData.name}
                  onChange={(e) => setAddFormData({ ...addFormData, name: e.target.value })}
                  placeholder="Enter team name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-player1">Player 1</Label>
                <Select
                  value={addFormData.player1Id}
                  onValueChange={(value) => setAddFormData({ ...addFormData, player1Id: value })}
                >
                  <SelectTrigger id="new-player1">
                    <SelectValue placeholder="Select player 1" />
                  </SelectTrigger>
                  <SelectContent>
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        {profile.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-player2">Player 2 (Optional)</Label>
                <Select
                  value={addFormData.player2Id}
                  onValueChange={(value) => setAddFormData({ ...addFormData, player2Id: value })}
                >
                  <SelectTrigger id="new-player2">
                    <SelectValue placeholder="Select player 2 (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        {profile.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-division">Division</Label>
                <Select
                  value={addFormData.divisionId}
                  onValueChange={(value) => setAddFormData({ ...addFormData, divisionId: value })}
                >
                  <SelectTrigger id="new-division">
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
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddSubmit}
                disabled={!addFormData.name || !addFormData.player1Id || !addFormData.divisionId}
              >
                Add Team
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default TeamsTab;