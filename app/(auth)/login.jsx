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

// Obsidian-black sign-in screen authenticating via bcrypt/JWT with optional biometric lock setup
export default function LoginScreen() {
  const router = useRouter();
  const login = useStore((state) => state.login);
  const setBiometricLock = useStore((state) => state.setBiometricLock);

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

  // Submit credentials to backend login endpoint and persist returned JWT
  const handleLogin = async () => {
    if (isSubmitting) return;
    setErrorMessage('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(cleanEmail, password);
      if (biometricSupported && enableBiometric) {
        await setBiometricLock(true, false);
      }
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(
        error.message || 'Could not sign in. Check your backend server and credentials.'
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
        {/* Floating Rydex logo directly on obsidian black */}
        <View style={styles.brandSection}>
          <RydexLogo size={120} bgColor={COLORS.splashBg} showWordmark />
          <Text style={styles.brandSub}>Sign in once — stay signed in automatically</Text>
        </View>

        <View style={[styles.card, SHADOWS.elevated]}>
          <Text style={styles.heading}>Welcome Back</Text>
          <Text style={styles.subheading}>
            Sign in to sync your vehicles, ₹ expenses, and service reminders.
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
            <Text style={styles.label}>Password</Text>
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
                placeholder="Enter your password"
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
                    Require Fingerprint / Face ID on reopen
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
            onPress={handleLogin}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>
              {isSubmitting ? 'Signing In...' : 'Sign In'}
            </Text>
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>New to Rydex?</Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.switchLink}>Create Account</Text>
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
    marginBottom: 20,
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
    marginBottom: 18,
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
