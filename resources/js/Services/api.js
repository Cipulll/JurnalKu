class ApiError extends Error {
    constructor(message, status, errors = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

const REQUEST_TIMEOUT_MS = 20000;

async function request(path, { method = 'GET', body } = {}, attempt = 0) {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;
    const headers = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    if (csrfToken) {
        headers['X-CSRF-TOKEN'] = csrfToken;
    }
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    let response;
    try {
        response = await fetch(path, {
            method,
            credentials: 'same-origin',
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
    } catch (error) {
        // Jaringan putus / server terlalu lama: coba sekali lagi untuk GET.
        if (method === 'GET' && attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 800));
            return request(path, { method, body }, 1);
        }
        throw new ApiError(
            navigator.onLine === false
                ? 'Kamu sedang offline. Periksa koneksi internet, lalu coba lagi.'
                : 'Koneksi ke server gagal atau terlalu lama. Coba lagi sebentar lagi.',
            0
        );
    }

    if (response.status === 204) {
        return null;
    }

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
        ? await response.json()
        : { message: await response.text() };

    if (!response.ok) {
        // Sesi berakhir di tengah pemakaian: beri tahu aplikasi agar
        // kembali ke halaman masuk dengan pesan yang jelas.
        if ((response.status === 401 || response.status === 419)
            && !path.startsWith('/auth/')
            && path !== '/app-api/bootstrap') {
            window.dispatchEvent(new CustomEvent('jurnalku:session-expired'));
        }
        if (method === 'GET' && response.status >= 500 && attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 800));
            return request(path, { method, body }, 1);
        }
        throw new ApiError(
            payload.message || `Permintaan gagal (${response.status}).`,
            response.status,
            payload.errors || {}
        );
    }

    if (!contentType.includes('application/json')) {
        throw new ApiError('Server mengirim respons yang tidak dikenali.', response.status);
    }

    return payload;
}

function updateCsrfToken(response) {
    const csrfMeta = document.querySelector('meta[name="csrf-token"]');
    if (csrfMeta && response?.csrfToken) csrfMeta.content = response.csrfToken;
}

export const api = {
    request,
    bootstrap: () => request('/app-api/bootstrap'),
    login: async (credentials) => {
        const response = await request('/auth/login', { method: 'POST', body: credentials });
        updateCsrfToken(response);
        return response;
    },
    register: async (details) => {
        const response = await request('/auth/register', { method: 'POST', body: details });
        updateCsrfToken(response);
        return response;
    },
    logout: async () => {
        const response = await request('/auth/logout', { method: 'POST', body: {} });
        updateCsrfToken(response);
        return response;
    },
    changePassword: async (details) => {
        const response = await request('/app-api/change-password', { method: 'POST', body: details });
        updateCsrfToken(response);
        return response;
    },
    createTask: (task) => request('/app-api/tasks', { method: 'POST', body: task }),
    updateTask: (id, task) => request(`/app-api/tasks/${id}`, { method: 'PATCH', body: task }),
    deleteTask: (id) => request(`/app-api/tasks/${id}`, { method: 'DELETE' }),
    createTransaction: (transaction) => request('/app-api/transactions', { method: 'POST', body: transaction }),
    updateTransaction: (id, transaction) => request(`/app-api/transactions/${id}`, { method: 'PATCH', body: transaction }),
    deleteTransaction: (id) => request(`/app-api/transactions/${id}`, { method: 'DELETE' }),
    createNote: (note) => request('/app-api/notes', { method: 'POST', body: note }),
    updateNote: (id, note) => request(`/app-api/notes/${id}`, { method: 'PATCH', body: note }),
    deleteNote: (id) => request(`/app-api/notes/${id}`, { method: 'DELETE' }),
    saveBudget: (budget) => request('/app-api/budgets', { method: 'POST', body: budget }),
    deleteBudget: (id) => request(`/app-api/budgets/${id}`, { method: 'DELETE' }),
    saveGoal: (goal) => request('/app-api/goals', { method: 'POST', body: goal }),
    updateGoal: (id, goal) => request(`/app-api/goals/${id}`, { method: 'PATCH', body: goal }),
    deleteGoal: (id) => request(`/app-api/goals/${id}`, { method: 'DELETE' }),
};
