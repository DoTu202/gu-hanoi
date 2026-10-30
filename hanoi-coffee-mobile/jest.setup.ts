// Mock dùng chung cho mọi test: AsyncStorage chạy trong bộ nhớ thay cho native module.
import mockAsyncStorage from "@react-native-async-storage/async-storage/jest/async-storage-mock";

jest.mock("@react-native-async-storage/async-storage", () => mockAsyncStorage);

// Insets cố định cho SafeAreaView / useSafeAreaInsets.
jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default
);

// Font icon (.ttf) không có trong asset registry native khi chạy Jest; trong test chỉ cần một phần tử mang tên icon.
jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  const Icon = ({ name }: { name: string }) => React.createElement(Text, { testID: `icon-${name}` });
  return new Proxy({}, { get: (_, key) => (key === "__esModule" ? false : Icon) });
});

// Keychain/Keystore trong bộ nhớ. Map nằm ngoài factory để các module nạp qua
// jest.isolateModules (client.test.ts) dùng chung một kho với test.
const mockSecureStore = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecureStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureStore.delete(key);
  }),
  isAvailableAsync: jest.fn(async () => true),
}));
beforeEach(() => mockSecureStore.clear());
