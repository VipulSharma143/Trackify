import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { SearchBar } from '../components/common/SearchBar';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useLife } from '../context/LifeContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../theme/ThemeContext';
import type { NoteItem } from '../types/life.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatShortDate } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Notes'>;

const NOTE_CATEGORIES = ['General', 'Finance', 'Ideas', 'Planning', 'Personal'];

export function NotesScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { notes, addNote, updateNote, togglePinNote, deleteNote } = useLife();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<NoteItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<NoteItem | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [tagsRaw, setTagsRaw] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const visibleNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter(n => {
        if (catFilter !== 'All' && n.category !== catFilter) return false;
        if (
          q &&
          !`${n.title} ${n.content} ${n.category} ${n.tags.join(' ')}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAtUtc.localeCompare(a.updatedAtUtc);
      });
  }, [catFilter, notes, search]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setCategory('General');
    setTagsRaw('');
    setErrorText(null);
    setSheetOpen(true);
  };

  const openEdit = (note: NoteItem) => {
    setEditing(note);
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category);
    setTagsRaw(note.tags.join(', '));
    setErrorText(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim() && !content.trim()) {
      setErrorText('Enter a title or note body.');
      return;
    }
    const tags = tagsRaw
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const payload = {
      title: title.trim() || 'Untitled Note',
      content,
      category,
      tags,
    };
    if (editing) {
      await updateNote(editing.id, payload);
      showToast({ message: 'Note saved.', kind: 'success' });
    } else {
      await addNote(payload);
      showToast({ message: 'Note created.', kind: 'success' });
    }
    setSheetOpen(false);
  };

  return (
    <ScreenContainer screenId="life">
      <AppHeader
        title="Notes"
        subtitle={`${notes.length} local note(s)`}
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton title="Write" size="sm" icon="plus" onPress={openCreate} />
        }
      />

      <View style={{ marginBottom: spacing.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search notes & #tags…"
        />
      </View>

      <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
        {['All', ...NOTE_CATEGORIES].map(cat => {
          const active = catFilter === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setCatFilter(cat)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  { color: active ? colors.onPrimary : colors.textSecondary },
                ]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {visibleNotes.length === 0 ? (
        <EmptyState
          icon="notes"
          title="No notes yet"
          description="Save quick notes, checklists, tags, and pinned reminders right on your device."
          actionLabel="Create Note"
          onAction={openCreate}
        />
      ) : (
        visibleNotes.map(note => (
          <AppCard key={note.id} onPress={() => openEdit(note)}>
            <View style={styles.noteTop}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.subheading, { color: colors.text }]}>
                  {note.title}
                </Text>
                <Text
                  style={[
                    typography.micro,
                    { color: colors.textMuted, marginTop: 2 },
                  ]}
                >
                  {note.category} • {formatShortDate(note.updatedAtUtc)}
                </Text>
              </View>
              <View style={styles.noteActions}>
                <Pressable
                  accessibilityLabel={note.isPinned ? 'Unpin note' : 'Pin note'}
                  onPress={() => togglePinNote(note.id)}
                  style={{ padding: 6 }}
                >
                  <AppIcon
                    name="pin"
                    size={16}
                    color={note.isPinned ? colors.primary : colors.textMuted}
                  />
                </Pressable>
                <Pressable
                  accessibilityLabel="Delete note"
                  onPress={() => setConfirmDelete(note)}
                  style={{ padding: 6 }}
                >
                  <AppIcon name="trash" size={16} color={colors.danger} />
                </Pressable>
              </View>
            </View>

            {note.content ? (
              <Text
                numberOfLines={4}
                style={[
                  typography.body,
                  { color: colors.textSecondary, marginTop: 8 },
                ]}
              >
                {note.content}
              </Text>
            ) : null}

            {note.tags.length > 0 ? (
              <View style={[styles.chipRow, { marginTop: 10 }]}>
                {note.tags.map(tag => (
                  <View
                    key={tag}
                    style={[
                      styles.tagPill,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderRadius: radius.pill,
                      },
                    ]}
                  >
                    <Text
                      style={[typography.micro, { color: colors.textMuted }]}
                    >
                      #{tag}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </AppCard>
        ))
      )}

      <BottomSheet
        visible={sheetOpen}
        title={editing ? 'Edit Note' : 'New Note'}
        subtitle="Stored privately on your device"
        onClose={() => setSheetOpen(false)}
      >
        <InputField
          label="Title"
          value={title}
          onChangeText={val => {
            setTitle(val);
            setErrorText(null);
          }}
          placeholder="Note title"
          error={errorText}
        />
        <InputField
          label="Content"
          value={content}
          onChangeText={val => {
            setContent(val);
            setErrorText(null);
          }}
          placeholder="Write anything…"
          multiline
          numberOfLines={5}
        />
        <InputField
          label="Tags (comma-separated)"
          value={tagsRaw}
          onChangeText={setTagsRaw}
          placeholder="tax, budget, grocery"
        />

        <Text
          style={[
            typography.label,
            { color: colors.textSecondary, marginBottom: 6 },
          ]}
        >
          CATEGORY
        </Text>
        <View style={[styles.chipRow, { marginBottom: spacing.lg }]}>
          {NOTE_CATEGORIES.map(c => (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    category === c ? colors.primary : colors.surfaceMuted,
                  borderColor: category === c ? colors.primary : colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  {
                    color:
                      category === c ? colors.onPrimary : colors.textSecondary,
                  },
                ]}
              >
                {c}
              </Text>
            </Pressable>
          ))}
        </View>

        <AppButton
          title={editing ? 'Update Note' : 'Save Note'}
          fullWidth
          onPress={handleSave}
        />
      </BottomSheet>

      <ConfirmationDialog
        visible={Boolean(confirmDelete)}
        title="Move Note to Trash?"
        message={`"${confirmDelete?.title ?? ''}" will be moved to Trash.`}
        confirmLabel="Move to Trash"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await deleteNote(confirmDelete.id);
            showToast({ message: 'Note moved to Trash.', kind: 'info' });
          }
          setConfirmDelete(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  noteTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  noteActions: { flexDirection: 'row', alignItems: 'center' },
  tagPill: { paddingHorizontal: 9, paddingVertical: 3 },
});
