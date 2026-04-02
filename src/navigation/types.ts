/**
 * Navigation route param types for SecureAuth.
 */
export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Onboarding: undefined;
  Lock: undefined;
  Home: undefined;
  AddAccount: undefined;
  AccountDetail: { accountId: string };
  Settings: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
