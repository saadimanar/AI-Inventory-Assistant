"use client"

import React, { useState, useEffect, useRef } from "react"
import { toast } from "sonner"
import { ImagePlus, Loader2, Plus, X } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { InventoryItem, Folder } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"

/** Same limit the submit handler enforces (data URLs are stored with the item). */
const MAX_IMAGE_BYTES = 512_000

interface ItemFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: InventoryItem | null
  folders: Folder[]
  onSave: (data: Omit<InventoryItem, "id" | "createdAt" | "updatedAt">) => void
}

export function ItemFormDialog({ open, onOpenChange, item, folders, onSave }: ItemFormDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    quantity: 0,
    minQuantity: 5,
    price: 0,
    sku: "",
    folderId: null as string | null,
    tags: [] as string[],
    imageUrl: null as string | null,
  })
  const [tagInput, setTagInput] = useState("")
  const [quantityInputValue, setQuantityInputValue] = useState("")
  const [minQuantityInputValue, setMinQuantityInputValue] = useState("")
  const [priceInputValue, setPriceInputValue] = useState("")
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        minQuantity: item.minQuantity,
        price: item.price,
        sku: item.sku,
        folderId: item.folderId,
        tags: item.tags,
        imageUrl: item.imageUrl,
      })
      setPriceInputValue(item.price.toString())
      setQuantityInputValue(item.quantity.toString())
      setMinQuantityInputValue(item.minQuantity.toString())
      setImagePreview(item.imageUrl)
      setImageFile(null)
    } else {
      setFormData({
        name: "",
        description: "",
        quantity: 0,
        minQuantity: 5,
        price: 0,
        sku: "",
        folderId: null,
        tags: [],
        imageUrl: null,
      })
      setPriceInputValue("")
      setQuantityInputValue("")
      setMinQuantityInputValue("5")
      setImagePreview(null)
      setImageFile(null)
    }
    setTagInput("")
  }, [item, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsUploading(true)

    try {
      let finalImageUrl = formData.imageUrl

      if (imageFile) {
        if (imageFile.size > MAX_IMAGE_BYTES) {
          throw new Error("Image must be 512 KB or smaller for local storage")
        }
        finalImageUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = () => reject(new Error("Failed to read image file"))
          reader.readAsDataURL(imageFile)
        })
      }

      // Save item with the image URL
      onSave({
        ...formData,
        imageUrl: finalImageUrl,
      })
      onOpenChange(false)
    } catch (error) {
      console.error("Error saving item:", error)
      toast.error(error instanceof Error ? error.message : "Failed to save item")
    } finally {
      setIsUploading(false)
    }
  }

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase()
    if (tag && !formData.tags.includes(tag)) {
      setFormData({ ...formData, tags: [...formData.tags, tag] })
      setTagInput("")
    }
  }

  const removeTag = (tagToRemove: string) => {
    setFormData({ ...formData, tags: formData.tags.filter((t) => t !== tagToRemove) })
  }

  /** Same behaviour as the previous file input handler, shared with drag & drop. */
  const selectImageFile = (file: File) => {
    setImageFile(file)
    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) selectImageFile(file)
    e.target.value = "" // allow choosing the same file again after Remove
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith("image/")) selectImageFile(file)
    else if (file) toast.error("Please drop an image file")
  }

  const handleRemoveImage = () => {
    setImageFile(null)
    setImagePreview(null)
    setFormData({ ...formData, imageUrl: null })
  }

  const tooLarge = imageFile != null && imageFile.size > MAX_IMAGE_BYTES

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-form sm:p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-5 text-start">
          <DialogTitle className="text-title font-normal">{item ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription className="text-label">
            {item ? `Update the details for ${item.name}.` : "Fields marked * are required."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-6 py-5">
            {/* Photo */}
            <section aria-labelledby="form-photo" className="space-y-3">
              <h3 id="form-photo" className="text-section text-muted-foreground">Photo</h3>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="sr-only" tabIndex={-1} aria-hidden />
              {imagePreview ? (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-card border border-border bg-subtle sm:w-40">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local preview / data URL */}
                    <img src={imagePreview} alt="Item photo preview" className="size-full object-cover" crossOrigin="anonymous" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    {imageFile ? (
                      <p className="truncate text-body text-foreground">
                        {imageFile.name}{" "}
                        <span className="tabular-nums text-muted-foreground">({(imageFile.size / 1024).toFixed(1)} KB)</span>
                      </p>
                    ) : (
                      <p className="text-body text-foreground">Current photo</p>
                    )}
                    {tooLarge && (
                      <p className="text-label text-foreground" role="alert">
                        This image is over 500 KB and can’t be saved. Choose a smaller one.
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                        Replace
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={handleRemoveImage}>
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "flex w-full flex-col items-center justify-center gap-2 rounded-card border border-dashed px-6 py-8 text-center",
                    isDragging ? "border-primary bg-accent-soft" : "border-border bg-subtle hover:bg-hover"
                  )}
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-background">
                    <ImagePlus className="size-4 text-primary" />
                  </span>
                  <span className="text-body text-foreground">
                    Drop an image here or <span className="text-primary">browse</span>
                  </span>
                  <span className="text-label text-muted-foreground">PNG or JPG, up to 500 KB. 4:3 works best.</span>
                </button>
              )}
            </section>

            {/* Basics */}
            <section aria-labelledby="form-basics" className="space-y-4">
              <h3 id="form-basics" className="text-section text-muted-foreground">Basics</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="name" label="Name" required>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Cordless drill"
                    required
                  />
                </Field>
                <Field id="sku" label="SKU" required>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="e.g. GAR-001"
                    required
                  />
                </Field>
              </div>
              <Field id="description" label="Description">
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="What is it, where is it kept…"
                  rows={3}
                />
              </Field>
            </section>

            {/* Stock & price */}
            <section aria-labelledby="form-stock" className="space-y-4">
              <h3 id="form-stock" className="text-section text-muted-foreground">Stock & price</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="quantity" label="Quantity" required>
                  <Input
                    id="quantity"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    className="tabular-nums"
                    value={quantityInputValue}
                    onChange={(e) => {
                      const raw = e.target.value
                      setQuantityInputValue(raw)
                      const num = parseInt(raw, 10)
                      setFormData((prev) => ({ ...prev, quantity: Number.isNaN(num) ? 0 : num }))
                    }}
                    required
                  />
                </Field>
                <Field id="minQuantity" label="Minimum" hint="Low-stock alert at or below this.">
                  <Input
                    id="minQuantity"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    className="tabular-nums"
                    value={minQuantityInputValue}
                    onChange={(e) => {
                      const raw = e.target.value
                      setMinQuantityInputValue(raw)
                      const num = parseInt(raw, 10)
                      setFormData((prev) => ({ ...prev, minQuantity: Number.isNaN(num) ? 0 : num }))
                    }}
                  />
                </Field>
                <Field id="price" label="Price (₪)" required>
                  <Input
                    id="price"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    className="tabular-nums"
                    value={priceInputValue}
                    onChange={(e) => {
                      const raw = e.target.value
                      setPriceInputValue(raw)
                      const num = parseFloat(raw)
                      setFormData((prev) => ({ ...prev, price: Number.isNaN(num) ? 0 : num }))
                    }}
                    required
                  />
                </Field>
              </div>
            </section>

            {/* Organize */}
            <section aria-labelledby="form-organize" className="space-y-4">
              <h3 id="form-organize" className="text-section text-muted-foreground">Organize</h3>
              <Field id="folder" label="Folder">
                <Select
                  value={formData.folderId || "none"}
                  onValueChange={(value) => setFormData({ ...formData, folderId: value === "none" ? null : value })}
                >
                  <SelectTrigger id="folder" className="w-full">
                    <SelectValue placeholder="Select a folder" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No folder</SelectItem>
                    {folders.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} aria-hidden />
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="tag-input" label="Tags" hint="Press Enter to add.">
                <div className="flex gap-2">
                  <Input
                    id="tag-input"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="e.g. tools"
                    className="min-w-0 flex-1"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addTag()
                      }
                    }}
                  />
                  <Button type="button" variant="outline" size="icon" className="size-10" onClick={addTag} aria-label="Add tag">
                    <Plus className="size-4" />
                  </Button>
                </div>
              </Field>
              {formData.tags.length > 0 && (
                <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
                  {formData.tags.map((tag) => (
                    <li key={tag} className="flex items-center gap-1 rounded-full bg-subtle py-0.5 ps-2.5 pe-1 text-label text-foreground">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-hover hover:text-foreground"
                        aria-label={`Remove tag ${tag}`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Sticky actions */}
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-card px-6 py-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isUploading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isUploading || tooLarge}>
              {isUploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {item ? "Saving…" : "Adding…"}
                </>
              ) : item ? (
                "Save changes"
              ) : (
                "Add item"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  id,
  label,
  required,
  hint,
  children,
}: {
  id: string
  label: string
  required?: boolean
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-label font-normal text-foreground">
        {label}
        {required && (
          <span className="text-muted-foreground" aria-hidden>
            *
          </span>
        )}
      </Label>
      {children}
      {hint && <p className="text-label text-muted-foreground">{hint}</p>}
    </div>
  )
}
