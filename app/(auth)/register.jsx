import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../../store/useStore';
import RydexLogo from '../../components/RydexLogo';
import { COLORS, SHADOWS } from '../../constants/theme';
import { isBiometricAvailable } from '../../utils/biometrics';

// Obsidian-black registration screen creating a bcrypt-hashed account with optional biometric lock
export default function RegisterScreen() {
  const router = useRouter();
  const register = useStore((state) => state.register);
  const setBiometricLock = useStore((state) => state.setBiometricLock);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [enableBiometric, setEnableBiometric] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check device biometric hardware availability on mount
  useEffect(() => {
    isBiometricAvailable().then((available) => {
      setBiometricSupported(available);
      if (available) setEnableBiometric(true);
    });
  }, []);

  // Submit new account details to backend register endpoint
  const handleRegister = async () => {
    if (isSubmitting) return;
    setErrorMessage('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName || !cleanEmail) {
      setErrorMessage('Please enter your name and email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register(cleanName, cleanEmail, password);
      if (biometricSupported && enableBiometric) {
        await setBiometricLock(true, false);
      }
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(
        error.message || 'Could not register. Check your backend server and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandSection}>
          <RydexLogo size={108} bgColor={COLORS.splashBg} showWordmark />
          <Text style={styles.brandSub}>Create your Rydex garage account</Text>
        </View>

        <View style={[styles.card, SHADOWS.elevated]}>
          <Text style={styles.heading}>Create Account</Text>
          <Text style={styles.subheading}>
            Secured with bcrypt encryption, JWT session, and optional biometrics.
          </Text>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={18}
                color="#FB7185"
              />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputRow}>
              <MaterialCommunityIcons
                name="account-outline"
                size={18}
                color="#94A3B8"
              />
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Harshit Pandya"
                placeholderTextColor="#64748B"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputRow}>
              <MaterialCommunityIcons
                name="email-outline"
                size={18}
                color="#94A3B8"
              />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholderTextColor="#64748B"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password (min 6 chars)</Text>
            <View style={styles.inputRow}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={18}
                color="#94A3B8"
              />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Choose a strong password"
                secureTextEntry={!showPassword}
                placeholderTextColor="#64748B"
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <MaterialCommunityIcons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>
          </View>

          {biometricSupported ? (
            <View style={styles.bioRow}>
              <View style={styles.bioLeft}>
                <MaterialCommunityIcons
                  name="fingerprint"
                  size={20}
                  color="#22D3EE"
                />
                <View style={styles.bioTextWrap}>
                  <Text style={styles.bioTitle}>Biometric App Lock</Text>
                  <Text style={styles.bioSub}>
                    Unlock with Fingerprint / Face ID on reopen
                  </Text>
                </View>
              </View>
              <Switch
                value={enableBiometric}
                onValueChange={setEnableBiometric}
                trackColor={{ false: '#1E293B', true: 'rgba(34, 211, 238, 0.4)' }}
                thumbColor={enableBiometric ? '#22D3EE' : '#94A3B8'}
              />
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.primaryBtn, isSubmitting && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </Text>
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.switchLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.splashBg,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 18,
  },
  brandSub: {
    marginTop: 8,
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#0D1322',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.2)',
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
  },
  subheading: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 19,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(251, 113, 133, 0.14)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.3)',
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#FB7185',
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E2E8F0',
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#151E33',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 12,
    paddingHorizontal: 13,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.white,
  },
  bioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#151E33',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  bioLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  bioTextWrap: {
    flex: 1,
  },
  bioTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  bioSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  primaryBtn: {
    backgroundColor: '#22D3EE',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  primaryBtnText: {
    color: '#050811',
    fontSize: 16,
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
  },
  switchText: {
    fontSize: 13,
    color: '#94A3B8',
  },
  switchLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#22D3EE',
  },
});
