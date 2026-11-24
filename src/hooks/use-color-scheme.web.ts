import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * The native hook already resolves the platform appearance for web too.
 * Keeping this wrapper means the shared `use-color-scheme` import stays the same.
 */
export function useColorScheme() {
  return useRNColorScheme() ?? 'light';
}
