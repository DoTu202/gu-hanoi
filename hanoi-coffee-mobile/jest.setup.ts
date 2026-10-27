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
