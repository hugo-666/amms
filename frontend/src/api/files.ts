import { http } from '@/utils/request'

export interface UploadResult {
  url: string
  name?: string
  size?: number
}

export const filesApi = {
  upload: (file: File, field = 'file') => {
    const form = new FormData()
    form.append(field, file)
    return http.post<UploadResult>('/files', form)
  },
}
