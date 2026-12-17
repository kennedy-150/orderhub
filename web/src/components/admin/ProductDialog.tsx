import { useRef } from 'react';
import { ImageUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { CreateProductInput, Product } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ProductImage } from '@/components/ProductImage';
import { useCategories, useCreateProduct, useUpdateProduct, useUploadProductImage } from '@/hooks/queries';
import { useAuth } from '@/hooks/useAuth';
import { errorMessage } from '@/lib/api';
import { ProductForm } from './ProductForm';

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product;
}

export function ProductDialog({ open, onOpenChange, product }: ProductDialogProps) {
  const { isAdmin } = useAuth();
  const categories = useCategories();
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const upload = useUploadProductImage();
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    if (!product || !file) return;
    if (file.size > 2 * 1024 * 1024) return void toast.error('Image must be 2 MB or smaller');
    upload.mutate({ id: product.id, file }, { onSuccess: () => toast.success('Image uploaded'), onError: (err) => toast.error(errorMessage(err)) });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{product ? `Edit ${product.name}` : 'Add a product'}</DialogTitle>
          <DialogDescription>{product ? 'Update details, stock or image.' : 'New products appear in the shop straight away if visible.'}</DialogDescription>
        </DialogHeader>

        {product && (
          <div className="flex items-center gap-4">
            <div className="w-28 overflow-hidden rounded-md border">
              <ProductImage name={product.name} imageUrl={upload.data?.imageUrl ?? product.imageUrl} decorative />
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" id="product-image" onChange={(e) => handleFile(e.target.files?.[0])} />
            <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
              {upload.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ImageUp aria-hidden="true" />} Upload image
            </Button>
          </div>
        )}

        <ProductForm
          key={product?.id ?? 'new'}
          product={product}
          categories={categories.data ?? []}
          canEditPrice={!product || isAdmin}
          onCancel={() => onOpenChange(false)}
          onSubmit={async (input) => {
            try {
              if (product) await update.mutateAsync({ id: product.id, input });
              // Adding validates with createProductSchema, so every field is present.
              else await create.mutateAsync(input as CreateProductInput);
              toast.success(product ? 'Product updated' : 'Product added');
              onOpenChange(false);
            } catch (err) {
              toast.error(errorMessage(err));
              throw err;
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
