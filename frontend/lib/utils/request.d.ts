interface RequestOptions {
    url: string;
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    data?: any;
    header?: Record<string, string>;
    showLoading?: boolean;
    showError?: boolean;
}
export declare const api: {
    get<T = any>(url: string, data?: any, options?: Partial<RequestOptions>): Promise<T>;
    post<T = any>(url: string, data?: any, options?: Partial<RequestOptions>): Promise<T>;
    put<T = any>(url: string, data?: any, options?: Partial<RequestOptions>): Promise<T>;
    delete<T = any>(url: string, data?: any, options?: Partial<RequestOptions>): Promise<T>;
    getBaseUrl(): any;
};
export default api;
//# sourceMappingURL=request.d.ts.map