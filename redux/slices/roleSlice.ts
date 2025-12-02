import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export type Role = 'admin' | 'buildingManager' | '';

interface RoleState {
  role: Role
}

const initialState: RoleState = {
  role: '', 
}

const roleSlice = createSlice({
  name: 'role',
  initialState,
  reducers: {
    setRole: (state, action: PayloadAction<Role>) => {
      state.role = action.payload
    },
    clearRole: (state) => {
      state.role = ''
    },
  },
})

export const { setRole, clearRole } = roleSlice.actions
export default roleSlice.reducer