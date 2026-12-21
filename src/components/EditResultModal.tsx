import { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import {
  updateResult,
  parseWorkoutDate,
  ResultEdits,
  WorkoutResult,
} from '../storage/workoutStorage';
import { colors, spacing } from '../theme';

interface EditResultModalProps {
  result: WorkoutResult | null; // null = closed
  wodName: string;
  onClose: () => void;
  onSaved: () => void;
}

export function EditResultModal({ result, wodName, onClose, onSaved }: EditResultModalProps) {
  const { height } = useWindowDimensions();

  return (
    <Modal visible={!!result} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.card, { maxHeight: height - spacing.lg * 2 }]}>
          {/* Keyed so the fields re-seed whenever a different result is opened. */}
          {result && (
            <EditForm key={result.id} result={result} wodName={wodName} onClose={onClose} onSaved={onSaved} />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Local calendar day as YYYY-MM-DD, matching the date shown on the card.
function toDateInput(iso: string): string {
  const d = parseWorkoutDate(iso);
  if (!d) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const isWhole = (s: string) => /^\d+$/.test(s);

function EditForm({ result, wodName, onClose, onSaved }: EditResultModalProps & { result: WorkoutResult }) {
  const hasTime = result.timeSeconds !== undefined;
  const hasRounds = result.rounds !== undefined;
  const initialDate = toDateInput(result.date);

  const [rx, setRx] = useState(result.rx);
  const [minutes, setMinutes] = useState(hasTime ? String(Math.floor(result.timeSeconds! / 60)) : '');
  const [seconds, setSeconds] = useState(hasTime ? String(result.timeSeconds! % 60).padStart(2, '0') : '');
  const [rounds, setRounds] = useState(hasRounds ? String(result.rounds) : '');
  const [reps, setReps] = useState(String(result.reps ?? 0));
  const [date, setDate] = useState(initialDate);
  const [notes, setNotes] = useState(result.notes);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    // Only send what changed, so a field synced from another device while this
    // was open isn't overwritten with the older value.
    const edits: ResultEdits = {};
    if (rx !== result.rx) edits.rx = rx;
    if (notes !== result.notes) edits.notes = notes;

    if (hasTime) {
      const m = minutes || '0';
      const s = seconds || '0';
      const total = parseInt(m, 10) * 60 + parseInt(s, 10);
      if (!isWhole(m) || !isWhole(s) || parseInt(s, 10) > 59 || total === 0) {
        setError('Enter a valid time (seconds 0–59).');
        return;
      }
      if (total !== result.timeSeconds) edits.timeSeconds = total;
    }

    if (hasRounds) {
      const extra = reps || '0';
      if (!isWhole(rounds) || !isWhole(extra)) {
        setError('Enter whole numbers for rounds and reps.');
        return;
      }
      if (parseInt(rounds, 10) !== result.rounds) edits.rounds = parseInt(rounds, 10);
      if (parseInt(extra, 10) !== (result.reps ?? 0)) edits.reps = parseInt(extra, 10);
    }

    if (date !== initialDate) {
      const d = new Date(`${date}T12:00:00`);
      // The round-trip check rejects days that roll over, like 2026-02-31.
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(d.getTime()) || toDateInput(d.toISOString()) !== date) {
        setError('Enter the date as YYYY-MM-DD.');
        return;
      }
      edits.date = d.toISOString();
    }

    if (Object.keys(edits).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      if (!(await updateResult(result.id, edits))) {
        setError('This workout is no longer in your log. Close and try again.');
        setSaving(false);
        return;
      }
    } catch {
      setError('Could not save changes. Please try again.');
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <>
      <ScrollView style={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Edit result</Text>
        <Text style={styles.subtitle}>{wodName}</Text>

        <View style={styles.segment}>
          <TouchableOpacity
            style={[styles.segmentBtn, rx && styles.segmentBtnOn]}
            onPress={() => setRx(true)}
            accessibilityRole="button"
            accessibilityState={{ selected: rx }}
          >
            <Text style={[styles.segmentText, rx && styles.segmentTextOn]} numberOfLines={1}>RX</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, !rx && styles.segmentBtnOn]}
            onPress={() => setRx(false)}
            accessibilityRole="button"
            accessibilityState={{ selected: !rx }}
          >
            <Text style={[styles.segmentText, !rx && styles.segmentTextOn]} numberOfLines={1}>SCALED</Text>
          </TouchableOpacity>
        </View>
        {result.isPublic && !rx && (
          <Text style={styles.hint}>Scaled results come off the leaderboard.</Text>
        )}

        {hasTime && (
          <View style={styles.row}>
            <Field label="Minutes" value={minutes} onChange={setMinutes} numeric />
            <Field label="Seconds" value={seconds} onChange={setSeconds} numeric />
          </View>
        )}
        {hasRounds && (
          <View style={styles.row}>
            <Field label="Rounds" value={rounds} onChange={setRounds} numeric />
            <Field label="Extra reps" value={reps} onChange={setReps} numeric />
          </View>
        )}
        <View style={styles.row}>
          <Field label="Date (YYYY-MM-DD)" value={date} onChange={setDate} />
        </View>
        <View style={styles.row}>
          <Field label="Notes" value={notes} onChange={setNotes} multiline />
        </View>
      </ScrollView>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.buttons}>
        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
          <Text style={styles.cancelText} numberOfLines={1}>CANCEL</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.5 }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveText} numberOfLines={1}>SAVE</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

function Field({ label, value, onChange, numeric, multiline }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  numeric?: boolean;
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChange}
        accessibilityLabel={label}
        keyboardType={numeric ? 'number-pad' : 'default'}
        selectTextOnFocus={numeric}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  // flexShrink defaults to 0 in React Native; without it maxHeight on the card
  // has no effect and SAVE/CANCEL get pushed offscreen by the keyboard.
  body: {
    flexShrink: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.md,
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    overflow: 'hidden',
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  segmentBtnOn: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  segmentTextOn: {
    color: colors.background,
  },
  hint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  field: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  // minWidth 0 lets paired inputs shrink on web, where <input> has an
  // intrinsic width that would otherwise overflow the card.
  input: {
    minWidth: 0,
    width: '100%',
    backgroundColor: colors.background,
    color: colors.text,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 16,
  },
  inputMultiline: {
    minHeight: 72,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
    marginTop: spacing.md,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  cancelText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  saveText: {
    color: colors.background,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
