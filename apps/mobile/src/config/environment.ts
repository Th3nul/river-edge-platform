import { parseApiOrigin } from "./api-origin";

type MobileEnvironment = {
  readonly apiOrigin: string | undefined;
};

// Expo embeds public settings in the bundle. Only read explicitly named values.
export const environment: MobileEnvironment = {
  apiOrigin: parseApiOrigin(process.env.EXPO_PUBLIC_API_ORIGIN, __DEV__),
};
