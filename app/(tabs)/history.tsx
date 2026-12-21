import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { saveGeneratedWod } from '../../src/storage/generatedWodStorage';
import {
  getResults,
  deleteResult,
  setResultPublic,
  formatTime,
  formatWorkoutDate,
  workoutDateMs,
  WorkoutResult,
} from '../../src/storage/workoutStorage';
import { getFavorites, toggleFavorite } from '../../src/storage/favoritesStorage';
import { getProfile } from '../../src/storage/profileStorage';
import { formatResultText, shareResultText } from '../../src/lib/share';
import { getWorkouts } from '../../src/data/workoutData';
import { onSynced, requestSync } from '../../src/lib/sync';
import { EditResultModal } from '../../src/components/EditResultModal';
import { colors, spacing } from '../../src/theme';

export default function HistoryScreen() {
  const [results, setResults] = useState<WorkoutResult[]>([]);
  const [favWodIds, setFavWodIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<'all' | 'fav' | 'pr' | 'rx' | 'scaled'>('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<WorkoutResult | null>(null);
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      loadResults();
      requestSync(); // pull any changes made elsewhere when this tab is opened
    }, [])
  );

  // Re-read after a background sync (e.g. data pulled from another device).
  useEffect(() => onSynced(() => loadResults()), []);

  async function loadResults() {
    const [all, favIds] = await Promise.all([getResults(), getFavorites()]);
    setResults(all.sort((a, b) => workoutDateMs(b.date) - workoutDateMs(a.date)));
    setFavWodIds(new Set(favIds));
  }

  async function handleDelete(resultId: string) {
    const confirmed = Platform.OS === 'web'
      ? window.confirm('Delete this result?')
      : await new Promise<boolean>(resolve => {
          Alert.alert('Delete Result', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
          ]);
        });
    if (confirmed) {
      await deleteResult(resultId);
      loadResults();
    }
  }

  async function doAgain(r: WorkoutResult, mode: 'timer' | 'log') {
    if (r.wodId.startsWith('custom-')) {
      await saveGeneratedWod({
        type: 'for-time',
        description: r.wodDescription || r.wodName || 'Custom WOD',
        movements: [],
        name: r.wodName,
      });
      router.push(`/log/custom?mode=${mode}`);
    } else {
      router.push(`/log/${r.wodId}?mode=${mode}`);
    }
  }

  function getWodName(r: WorkoutResult): string {
    if (r.wodName) return r.wodName;
    if (r.wodId.startsWith('custom-')) return 'Custom WOD';
    return getWorkouts().find((w) => w.id === r.wodId)?.name || r.wodId;
  }

  async function handleShare(r: WorkoutResult) {
    const wod = getWorkouts().find((w) => w.id === r.wodId);
    const text = formatResultText({
      wodName: getWodName(r),
      wodId: r.wodId,
      workout: wod?.workout || r.wodDescription,
      timeSeconds: r.timeSeconds,
      rounds: r.rounds,
      reps: r.reps,
      rx: r.rx,
    });
    const outcome = await shareResultText(text);
    if (outcome === 'copied') {
      if (Platform.OS === 'web') window.alert('Result copied to clipboard!');
      else Alert.alert('Copied', 'Result copied to clipboard.');
    }
  }

  async function handleToggleLeaderboard(r: WorkoutResult) {
    // Removing is always allowed.
    if (r.isPublic) {
      await setResultPublic(r.id, false);
      loadResults();
      return;
    }
    // Submitting requires a public athlete profile (username) for the entry.
    const profile = await getProfile();
    if (!profile) {
      const msg = 'Set up your athlete profile (username) on the Me tab before submitting to the leaderboard.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Profile needed', msg);
      return;
    }
    await setResultPublic(r.id, true);
    loadResults();
    const done = 'Submitted to the leaderboard!';
    if (Platform.OS === 'web') window.alert(done);
    else Alert.alert('Done', done);
  }

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>WORKOUT LOG</Text>
        <View style={styles.logSubRow}>
          <Text style={styles.subtitle}>{results.length} workouts logged</Text>
          <TouchableOpacity onPress={() => router.push('/export')} style={styles.exportBtn}>
            <Ionicons name="download-outline" size={18} color={colors.primary} />
            <Text style={styles.exportLink}>Export</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterBtn, filter === 'all' && styles.filterBtnActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>ALL</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterBtn, filter === 'fav' && styles.filterBtnActive]}
            onPress={() => setFilter(filter === 'fav' ? 'all' : 'fav')}
          >
            <Text style={[styles.filterText, filter === 'fav' && styles.filterTextActive]}>{filter === 'fav' ? '★' : '☆'} Favs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterBtn, filter === 'pr' && styles.filterBtnActive]}
            onPress={() => setFilter(filter === 'pr' ? 'all' : 'pr')}
          >
            <Text style={[styles.filterText, filter === 'pr' && styles.filterTextActive]}>PRs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterBtn, filter === 'rx' && styles.filterBtnActive]}
            onPress={() => setFilter(filter === 'rx' ? 'all' : 'rx')}
          >
            <Text style={[styles.filterText, filter === 'rx' && styles.filterTextActive]}>Rx</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterBtn, filter === 'scaled' && styles.filterBtnActive]}
            onPress={() => setFilter(filter === 'scaled' ? 'all' : 'scaled')}
          >
            <Text style={[styles.filterText, filter === 'scaled' && styles.filterTextActive]}>Scaled</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchRow}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search log by workout name"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {results.length === 0 && (
          <Text style={styles.empty}>No workouts logged yet. Get after it!</Text>
        )}

        {(() => {
          const q = search.trim().toLowerCase();
          const visible = results.filter((r) => {
            if (filter === 'fav' && !favWodIds.has(r.wodId)) return false;
            if (filter === 'pr' && !r.isPR) return false;
            if (filter === 'rx' && !r.rx) return false;
            if (filter === 'scaled' && r.rx) return false;
            if (q && !getWodName(r).toLowerCase().includes(q)) return false;
            return true;
          });
          if (results.length > 0 && visible.length === 0) {
            return <Text style={styles.empty}>No workouts match your search.</Text>;
          }
          return visible.map((r) => (
          <TouchableOpacity
            key={r.id}
            style={styles.card}
            onPress={() => setExpandedId(expandedId === r.id ? null : r.id)}
            onLongPress={() => handleDelete(r.id)}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <TouchableOpacity
                  onPress={async (e) => {
                    e.stopPropagation();
                    await toggleFavorite(r.wodId);
                    loadResults();
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={favWodIds.has(r.wodId) ? styles.favStar : styles.favStarEmpty}>
                    {favWodIds.has(r.wodId) ? '★' : '☆'}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.wodName}>{getWodName(r)}</Text>
              </View>
              <Text style={styles.date}>
                {formatWorkoutDate(r.date)}
              </Text>
            </View>

            <View style={styles.scoreRow}>
              {r.timeSeconds !== undefined && (
                <Text style={styles.score}>{formatTime(r.timeSeconds)}</Text>
              )}
              {r.rounds !== undefined && r.rounds > 0 && (
                <Text style={styles.score}>
                  {r.rounds} rounds{r.reps ? ` + ${r.reps} reps` : ''}
                </Text>
              )}
              <View style={styles.badges}>
                {r.rx && <Text style={styles.rxBadge}>Rx</Text>}
                {!r.rx && <Text style={styles.scaledBadge}>Scaled</Text>}
                {r.isPR && <Text style={styles.prBadge}>PR</Text>}
              </View>
            </View>

            {expandedId === r.id && (
              <View style={styles.expandedSection}>
                {/* Workout description */}
                {(() => {
                  const wod = getWorkouts().find((w) => w.id === r.wodId);
                  const workout = wod?.workout || r.wodDescription;
                  return workout ? (
                    <View style={styles.expandedWorkoutBox}>
                      <Text style={styles.expandedWorkoutText}>{workout}</Text>
                    </View>
                  ) : null;
                })()}

                {/* Round splits */}
                {r.roundTimes && r.roundTimes.length > 0 && (
                  <View style={styles.roundSplits}>
                    {r.roundTimes.map((rt) => (
                      <Text key={rt.round} style={styles.roundSplitText}>
                        R{rt.round}: {formatTime(rt.splitSeconds)}
                      </Text>
                    ))}
                  </View>
                )}

                {/* Notes */}
                {r.notes ? <Text style={styles.notes}>{r.notes}</Text> : null}

                {/* Action buttons */}
                <View style={styles.actionRow}>
                  <TouchableOpacity style={[styles.actionBtn, styles.doAgainBtn]} onPress={() => doAgain(r, 'timer')}>
                    <Text style={styles.doAgainText}>DO AGAIN</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, styles.doAgainBtnLog]} onPress={() => doAgain(r, 'log')}>
                    <Text style={styles.doAgainTextLog}>LOG</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, styles.shareBtn]} onPress={() => setEditing(r)}>
                    <Ionicons name="create-outline" size={14} color={colors.primary} />
                    <Text style={styles.shareText}>EDIT</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.actionRow}>
                  <TouchableOpacity style={[styles.actionBtn, styles.shareBtn]} onPress={() => handleShare(r)}>
                    <Ionicons name="share-outline" size={14} color={colors.primary} />
                    <Text style={styles.shareText}>SHARE</Text>
                  </TouchableOpacity>
                  {r.rx && (
                    <TouchableOpacity
                      style={[styles.actionBtn, r.isPublic ? styles.leaderboardBtnOn : styles.leaderboardBtn]}
                      onPress={() => handleToggleLeaderboard(r)}
                    >
                      <Ionicons
                        name={r.isPublic ? 'trophy' : 'trophy-outline'}
                        size={14}
                        color={r.isPublic ? colors.background : colors.prGold}
                      />
                      <Text style={r.isPublic ? styles.leaderboardTextOn : styles.leaderboardText}>
                        {r.isPublic ? 'ON BOARD' : 'BOARD'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => handleDelete(r.id)}>
                    <Text style={styles.deleteText}>DELETE</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {expandedId !== r.id && r.roundTimes && r.roundTimes.length > 0 && (
              <View style={styles.roundSplits}>
                {r.roundTimes.map((rt) => (
                  <Text key={rt.round} style={styles.roundSplitText}>
                    R{rt.round}: {formatTime(rt.splitSeconds)}
                  </Text>
                ))}
              </View>
            )}

            {expandedId !== r.id && r.notes ? <Text style={styles.notes}>{r.notes}</Text> : null}
          </TouchableOpacity>
          ));
        })()}
      </ScrollView>
      <EditResultModal
        result={editing}
        wodName={editing ? getWodName(editing) : ''}
        onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); loadResults(); }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  logSubRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  exportLink: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.primary,
    textAlign: 'center',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 10 : 4,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  filterBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  filterBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  filterTextActive: {
    color: colors.background,
  },
  empty: {
    fontSize: 16,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  favStar: {
    fontSize: 20,
    color: colors.prGold,
  },
  favStarEmpty: {
    fontSize: 20,
    color: colors.textMuted,
  },
  wodName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  date: {
    fontSize: 13,
    color: colors.textMuted,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  score: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.primary,
  },
  badges: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  rxBadge: {
    backgroundColor: '#002B12',
    color: colors.success,
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.success,
    overflow: 'hidden',
  },
  scaledBadge: {
    backgroundColor: colors.cardBorder,
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
  prBadge: {
    backgroundColor: colors.prGold,
    color: colors.background,
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
  roundSplits: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  roundSplitText: {
    fontSize: 12,
    color: colors.textSecondary,
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    overflow: 'hidden',
  },
  notes: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
  expandedSection: {
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    paddingTop: spacing.sm,
  },
  expandedWorkoutBox: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  expandedWorkoutText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
  },
  // Two tidy rows of equal-width action buttons.
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  doAgainBtn: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  doAgainText: {
    color: colors.background,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  doAgainBtnLog: {
    backgroundColor: colors.card,
    borderColor: colors.primary,
  },
  doAgainTextLog: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  shareBtn: {
    backgroundColor: colors.card,
    borderColor: colors.primary,
  },
  shareText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  leaderboardBtn: {
    backgroundColor: colors.card,
    borderColor: colors.prGold,
  },
  leaderboardText: {
    color: colors.prGold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  leaderboardBtnOn: {
    backgroundColor: colors.prGold,
    borderColor: colors.prGold,
  },
  leaderboardTextOn: {
    color: colors.background,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  deleteBtn: {
    backgroundColor: colors.card,
    borderColor: colors.danger,
  },
  deleteText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
