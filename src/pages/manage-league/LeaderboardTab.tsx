import Leaderboard from '@/components/Leaderboard';

interface LeaderboardTabProps {
  leagueId: string | undefined;
}

const LeaderboardTab = ({ leagueId }: LeaderboardTabProps) => {
  return (
    <>
      {leagueId && (
        <Leaderboard
          leagueId={leagueId}
          showDivisionFilter={true}
          compact={false}
        />
      )}
    </>
  );
};

export default LeaderboardTab;