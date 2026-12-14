import { configureStore } from '@reduxjs/toolkit'

import { authSlice } from '~/store/authSlice'
import { ensSlice } from '~/store/ensSlice'
import { eventsSlice } from '~/store/eventsSlice'
import { pageSlice } from '~/store/pageSlice'
import { splitsSlice } from '~/store/splitsSlice'
import { tokensSlice } from '~/store/tokensSlice'

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    ens: ensSlice.reducer,
    events: eventsSlice.reducer,
    page: pageSlice.reducer,
    splits: splitsSlice.reducer,
    tokens: tokensSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
})

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
