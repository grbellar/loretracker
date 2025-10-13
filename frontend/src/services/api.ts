import { getApiUrl } from '../config/api';

// Helper function for fetch with credentials
async function apiFetch(endpoint: string, options: RequestInit = {}) {
  return fetch(getApiUrl(endpoint), {
    credentials: 'include',
    ...options,
  });
}

// Helper function for JSON fetch
async function apiJson<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(endpoint, options);
  return response.json();
}

// Auth API
export const authApi = {
  status: () => apiFetch('/api/auth/status'),
  login: (username: string, password: string) =>
    apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }),
  register: (username: string, email: string, password: string) =>
    apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    }),
  logout: () =>
    apiFetch('/api/auth/logout', {
      method: 'POST',
    }),
  me: () => apiFetch('/api/auth/me'),
};

// Characters API
export const charactersApi = {
  getAll: () => apiFetch('/api/characters/all'),
  create: (data: any) =>
    apiFetch('/api/characters/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  get: (id: string) => apiFetch(`/api/characters/get/${id}`),
  update: (id: string, data: any) =>
    apiFetch(`/api/characters/update/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    apiFetch(`/api/characters/delete/${id}`, {
      method: 'DELETE',
    }),
};

// Locations API
export const locationsApi = {
  getAll: () => apiFetch('/api/locations/all'),
  create: (data: any) =>
    apiFetch('/api/locations/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  get: (id: string) => apiFetch(`/api/locations/get/${id}`),
  update: (id: string, data: any) =>
    apiFetch(`/api/locations/update/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    apiFetch(`/api/locations/delete/${id}`, {
      method: 'DELETE',
    }),
};

// Items API
export const itemsApi = {
  getAll: () => apiFetch('/api/items/all'),
  create: (data: any) =>
    apiFetch('/api/items/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  get: (id: string) => apiFetch(`/api/items/get/${id}`),
  update: (id: string, data: any) =>
    apiFetch(`/api/items/update/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    apiFetch(`/api/items/delete/${id}`, {
      method: 'DELETE',
    }),
};

// Organizations API
export const organizationsApi = {
  getAll: () => apiFetch('/api/organizations/all'),
  create: (data: any) =>
    apiFetch('/api/organizations/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  get: (id: string) => apiFetch(`/api/organizations/get/${id}`),
  update: (id: string, data: any) =>
    apiFetch(`/api/organizations/update/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    apiFetch(`/api/organizations/delete/${id}`, {
      method: 'DELETE',
    }),
};

// Moments API
export const momentsApi = {
  getAll: (params?: { entity_id?: string; entity_type?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.entity_id) queryParams.append('entity_id', params.entity_id);
    if (params?.entity_type) queryParams.append('entity_type', params.entity_type);
    const queryString = queryParams.toString();
    return apiFetch(`/api/moments/all${queryString ? `?${queryString}` : ''}`);
  },
  create: (data: any) =>
    apiFetch('/api/moments/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  get: (id: string, full = false) =>
    apiFetch(`/api/moments/get/${id}${full ? '?full=true' : ''}`),
  update: (id: string, data: any) =>
    apiFetch(`/api/moments/update/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    apiFetch(`/api/moments/delete/${id}`, {
      method: 'DELETE',
    }),
};

// Labels API
export const labelsApi = {
  createOnNode: (data: any) =>
    apiFetch('/api/labels/create-on-node', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  createOnRelationship: (data: any) =>
    apiFetch('/api/labels/create-on-relationship', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  forNode: (nodeId: string, nodeType: string) =>
    apiFetch(`/api/labels/for-node/${nodeId}?node_type=${nodeType}`),
  forRelationship: (relationshipId: string) =>
    apiFetch(`/api/labels/for-relationship/${relationshipId}`),
  getAll: (text?: string) =>
    apiFetch(`/api/labels/all${text ? `?text=${encodeURIComponent(text)}` : ''}`),
  nodesWithLabel: (text: string, nodeType?: string) => {
    const params = new URLSearchParams({ text });
    if (nodeType) params.append('node_type', nodeType);
    return apiFetch(`/api/labels/nodes-with-label?${params.toString()}`);
  },
  update: (labelId: string, data: any) =>
    apiFetch(`/api/labels/update/${labelId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (labelId: string) =>
    apiFetch(`/api/labels/delete/${labelId}`, {
      method: 'DELETE',
    }),
};

// Relationships API
export const relationshipsApi = {
  create: (data: any) =>
    apiFetch('/api/relationships/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  forEntity: (entityId: string, type?: string, direction?: string) => {
    const params = new URLSearchParams();
    if (type) params.append('type', type);
    if (direction) params.append('direction', direction);
    const queryString = params.toString();
    return apiFetch(`/api/relationships/for-entity/${entityId}${queryString ? `?${queryString}` : ''}`);
  },
  momentsForEntity: (entityId: string, entityType: string) =>
    apiFetch(`/api/relationships/moments-for-entity/${entityId}?entity_type=${entityType}`),
  entitiesInMoment: (momentId: string, entityType?: string) =>
    apiFetch(
      `/api/relationships/entities-in-moment/${momentId}${entityType ? `?entity_type=${entityType}` : ''}`
    ),
  delete: (relationshipId: string) =>
    apiFetch(`/api/relationships/delete/${relationshipId}`, {
      method: 'DELETE',
    }),
};

// Demo API (if exists)
export const demoApi = {
  check: () => apiFetch('/api/demo/check'),
  collections: () => apiFetch('/api/demo/collections'),
  populate: (data?: any) =>
    apiFetch('/api/demo/populate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data || {}),
    }),
  cleanup: () =>
    apiFetch('/api/demo/cleanup', {
      method: 'DELETE',
    }),
  generate: (data: any) =>
    apiFetch('/api/demo/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
};

// Export a helper to easily get the API URL for edge cases
export { getApiUrl };
