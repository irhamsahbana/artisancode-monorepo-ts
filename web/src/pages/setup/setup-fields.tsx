import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

import type { FormValues } from "./schema";
import type { Control } from "react-hook-form";

export function SetupFields({ control }: { control: Control<FormValues> }) {
  return (
    <>
      <FormField
        control={control}
        name="token"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Kode Setup</FormLabel>
            <FormControl>
              <Input
                placeholder="Tempel kode dari log server"
                autoComplete="off"
                {...field}
              />
            </FormControl>
            <FormDescription>
              Lihat terminal server API saat pertama kali dijalankan.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Nama Lengkap</FormLabel>
            <FormControl>
              <Input
                placeholder="Nama administrator"
                autoComplete="name"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input
                type="email"
                placeholder="admin@perusahaan.com"
                autoComplete="email"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
