import { Field, fieldAria } from "@/components/form-field";
import { RupiahInput } from "@/components/rupiah-input";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProdukForm, ProdukFormErrors } from "@/lib/produk";

/** Isian produk, dipakai di Cek link (simpan baru) dan dialog ubah produk. */
export function ProdukFields({
  idPrefix,
  value,
  onChange,
  errors = {},
  kategoriList,
  withCatatan = false,
}: {
  idPrefix: string;
  value: ProdukForm;
  onChange: (patch: Partial<ProdukForm>) => void;
  errors?: ProdukFormErrors;
  kategoriList: string[];
  withCatatan?: boolean;
}) {
  const id = (name: keyof ProdukForm) => `${idPrefix}-${name}`;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <Field label="Nama produk" htmlFor={id("nama")} error={errors.nama}>
          <Input {...fieldAria(id("nama"), errors.nama)} value={value.nama} onChange={(e) => onChange({ nama: e.target.value })} />
        </Field>
      </div>
      <Field label="Harga" htmlFor={id("harga")} error={errors.harga} hint="Opsional">
        <RupiahInput {...fieldAria(id("harga"), errors.harga)} value={value.harga} onValueChange={(harga) => onChange({ harga })} />
      </Field>
      <Field label="Kategori" htmlFor={id("kategori")} error={errors.kategori} hint="Opsional">
        <Input
          {...fieldAria(id("kategori"), errors.kategori)}
          list={`${idPrefix}-kategori-list`}
          value={value.kategori}
          onChange={(e) => onChange({ kategori: e.target.value })}
        />
        <datalist id={`${idPrefix}-kategori-list`}>
          {kategoriList.map((k) => (
            <option key={k} value={k} />
          ))}
        </datalist>
      </Field>
      <div className="md:col-span-2">
        <Field label="Link affiliate" htmlFor={id("linkAffiliate")} error={errors.linkAffiliate} hint="Opsional. Link dari Shopee Affiliate.">
          <Input
            {...fieldAria(id("linkAffiliate"), errors.linkAffiliate)}
            type="url"
            inputMode="url"
            autoComplete="off"
            value={value.linkAffiliate}
            onChange={(e) => onChange({ linkAffiliate: e.target.value })}
          />
        </Field>
      </div>
      {withCatatan && (
        <div className="md:col-span-2">
          <Field label="Catatan" htmlFor={id("catatan")} error={errors.catatan} hint="Opsional">
            <Textarea {...fieldAria(id("catatan"), errors.catatan)} value={value.catatan} onChange={(e) => onChange({ catatan: e.target.value })} />
          </Field>
        </div>
      )}
    </div>
  );
}
