import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { setShares } from "../api";
import { loadConnection } from "../storage";
import { colors } from "../theme";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Share">;

// Who a chat session is shared with, by email address. Every add/remove is
// saved on the server straight away (it keeps the list with the session).
export default function ShareScreen({ route, navigation }: Props) {
  const { name } = route.params;
  const [emails, setEmails] = useState<string[]>(route.params.emails);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(next: string[]): Promise<boolean> {
    setError("");
    setSaving(true);
    try {
      const conn = await loadConnection();
      if (!conn) {
        navigation.replace("Connect");
        return false;
      }
      const res = await setShares(conn, name, next);
      setEmails(res.shared_with);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function add() {
    const email = draft.trim().toLowerCase();
    if (!email || saving) return;
    if (emails.includes(email)) {
      setError("Already shared with that address.");
      return;
    }
    if (await save([...emails, email])) setDraft("");
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.help}>
          People you add here are recorded on the server as having access to the chat session
          "{name}".
        </Text>

        <Text style={styles.label}>Add a person</Text>
        <View style={styles.addRow}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="name@example.com"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            returnKeyType="done"
            onSubmitEditing={add}
          />
          <Pressable
            style={[styles.addButton, (!draft.trim() || saving) && styles.disabled]}
            onPress={add}
            disabled={!draft.trim() || saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.addText}>Add</Text>
            )}
          </Pressable>
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}

        <Text style={styles.label}>Shared with</Text>
        {emails.length === 0 ? (
          <Text style={styles.none}>Not shared with anyone yet.</Text>
        ) : (
          <View style={styles.list}>
            {emails.map((email) => (
              <View key={email} style={styles.row}>
                <Text style={styles.email} numberOfLines={1}>
                  {email}
                </Text>
                <Pressable
                  onPress={() => save(emails.filter((x) => x !== email))}
                  disabled={saving}
                  hitSlop={8}
                >
                  <Text style={styles.remove}>Remove</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  help: { color: colors.muted, fontSize: 13 },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 20,
    marginBottom: 8,
  },
  addRow: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    color: colors.fg,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  addButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 18,
    justifyContent: "center",
    minWidth: 64,
    alignItems: "center",
  },
  disabled: { opacity: 0.5 },
  addText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  error: { color: colors.danger, fontSize: 13, marginTop: 10 },
  none: { color: colors.muted, fontSize: 14 },
  list: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.card,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  email: { flex: 1, color: colors.fg, fontSize: 15 },
  remove: { color: colors.danger, fontSize: 14, marginLeft: 12 },
});
