import { toast } from 'sonner'

export async function copyText(label: string, value: string): Promise<void> {
  if (!value) {
    toast.error(`${label}: prázdne`)
    return
  }
  await navigator.clipboard.writeText(value)
  toast.success(`${label} skopírované`)
}