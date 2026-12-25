import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { AppNotification } from "@/lib/types";

interface NotificationState {
  items: AppNotification[];
  unreadCount: number;
}

const notificationSlice = createSlice({
  name: "notifications",
  initialState: { items: [], unreadCount: 0 } as NotificationState,
  reducers: {
    // First load from the API
    setNotifications(state, action: PayloadAction<NotificationState>) {
      state.items = action.payload.items;
      state.unreadCount = action.payload.unreadCount;
    },
    // A new one arrived live through the socket
    addNotification(state, action: PayloadAction<AppNotification>) {
      state.items = [action.payload, ...state.items].slice(0, 30);
      state.unreadCount += 1;
    },
    markAllRead(state) {
      state.items.forEach((item) => {
        item.read = true;
      });
      state.unreadCount = 0;
    },
  },
});

export const { setNotifications, addNotification, markAllRead } = notificationSlice.actions;
export default notificationSlice.reducer;
