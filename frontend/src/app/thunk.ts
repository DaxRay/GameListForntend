import { createAsyncThunk } from '@reduxjs/toolkit';
import type { Api } from '../services/api';
import type { ApiError } from '../domain/types';

export const createApiThunk = createAsyncThunk.withTypes<{ extra: Api; rejectValue: ApiError }>();
