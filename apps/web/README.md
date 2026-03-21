# SOS Now - Web Application

React-based frontend application built with Vite, TailwindCSS, and modern React patterns.

## Tech Stack

| Category | Library | Version | Purpose |
|----------|---------|---------|---------|
| **Framework** | React | 19 | UI framework |
| **Build Tool** | Vite | 7 | Development server & bundler |
| **Styling** | TailwindCSS | 4 | Utility-first CSS |
| **Routing** | React Router | 7 | Client-side routing |
| **State Management** | TanStack Query | 5 | Server state & caching |
| **API Client** | tRPC | 11 | Type-safe API calls |
| **Forms** | React Hook Form | 7 | Form state management |
| **Validation** | Zod | 4 | Schema validation |
| **UI Components** | shadcn/ui | - | Pre-built components (Base UI + Radix) |
| **Icons** | Lucide React | - | Icon library |
| **Maps** | Leaflet + React Leaflet | 5 | Interactive maps |
| **Animation** | Motion | 12 | Animations |
| **Real-time** | Socket.IO Client | 4 | WebSocket communication |

## Project Structure

```
src/
├── assets/           # Static assets (images, fonts, etc.)
├── components/
│   ├── ui/           # Base UI components (shadcn/ui)
│   └── form/         # Form field components (TextField, SelectField, etc.)
├── context/          # React context providers
├── hooks/            # Custom React hooks
├── lib/              # Utility functions
├── pages/            # Page components (route-based)
│   ├── home/         # Home page and related components
│   │   └── map/      # Map feature
│   │       ├── sidebar/
│   │       └── toolbar/
│   └── victims/      # Victims page
└── trpc/             # tRPC client configuration
```

## Getting Started

```bash
# From project root
bun run dev

# Or from this directory
bun run dev
```

The app runs at `http://localhost:3000`

## Path Aliases

This project uses `@/` as an alias for the `src/` directory:

```tsx
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
```

---

## Adding Components

### Adding UI Components (shadcn/ui)

We use [shadcn/ui](https://ui.shadcn.com/) for base UI components. To add a new component:

```bash
cd apps/web
bunx shadcn@latest add <component-name>
```

Example:

```bash
bunx shadcn@latest add dialog
bunx shadcn@latest add dropdown-menu
```

Components are installed to `src/components/ui/`.

### Creating Custom Components

1. **UI Components** → Place in `src/components/ui/`
2. **Form Fields** → Place in `src/components/form/`
3. **Feature Components** → Place in the relevant `src/pages/` subdirectory

#### Component Template

```tsx
import { cn } from "@/lib/utils";

type MyComponentProps = {
  title: string;
  className?: string;
};

export const MyComponent: React.FC<MyComponentProps> = ({ 
  title, 
  className 
}) => {
  return (
    <div className={cn("p-4 rounded-lg bg-card", className)}>
      <h2>{title}</h2>
    </div>
  );
};
```

---

## Creating Forms

Forms use **React Hook Form** + **Zod** for validation + custom field components.

### Step 1: Define the Schema

Create a Zod schema for form validation:

```tsx
import { z } from "zod";

export const userSchema = z.object({
  fullname: z.string().min(1, "Full name is required"),
  email: z.string().email("Invalid email address"),
  age: z.string().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
});

type UserFormValues = z.infer<typeof userSchema>;
```

### Step 2: Set Up the Form

```tsx
import { useForm, Controller, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const MyForm: React.FC = () => {
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      fullname: "",
      email: "",
      age: undefined,
      gender: undefined,
    },
  });

  const handleSubmit: SubmitHandler<UserFormValues> = async (values) => {
    console.log(values);
    // Call your API mutation here
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)}>
      {/* Form fields go here */}
    </form>
  );
};
```

### Step 3: Add Form Fields

Use the `Controller` component to connect fields to the form:

```tsx
import { Controller } from "react-hook-form";
import { TextField } from "@/components/form/text-field";
import { SelectField } from "@/components/form/select-field";
import { Button } from "@/components/ui/button";

<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
  {/* Text Field */}
  <Controller
    name="fullname"
    control={form.control}
    render={(props) => (
      <TextField
        label="Full Name"
        placeholder="e.g. John Doe"
        required
        {...props}
      />
    )}
  />

  {/* Email Field */}
  <Controller
    name="email"
    control={form.control}
    render={(props) => (
      <TextField
        label="Email"
        placeholder="e.g. john@example.com"
        type="email"
        {...props}
      />
    )}
  />

  {/* Select Field */}
  <Controller
    name="gender"
    control={form.control}
    render={(props) => (
      <SelectField
        label="Gender"
        placeholder="Select gender"
        options={[
          { label: "Male", value: "male" },
          { label: "Female", value: "female" },
          { label: "Other", value: "other" },
        ]}
        {...props}
      />
    )}
  />

  <Button type="submit">Submit</Button>
</form>
```

### Complete Form Example

```tsx
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller, type SubmitHandler } from "react-hook-form";
import { TextField } from "@/components/form/text-field";
import { SelectField } from "@/components/form/select-field";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";

const schema = z.object({
  fullname: z.string().min(1, "Full name is required"),
  email: z.string().email("Invalid email"),
  phone: z.string().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
});

type FormValues = z.infer<typeof schema>;

export const UserForm: React.FC = () => {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullname: "",
      email: "",
      phone: "",
      gender: undefined,
    },
  });

  // Example with tRPC mutation
  const createUser = api.user.create.useMutation({
    onSuccess: () => {
      form.reset();
      // Show success toast, close modal, etc.
    },
  });

  const handleSubmit: SubmitHandler<FormValues> = async (values) => {
    createUser.mutate(values);
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      <Controller
        name="fullname"
        control={form.control}
        render={(props) => (
          <TextField label="Full Name" placeholder="Enter name" required {...props} />
        )}
      />

      <Controller
        name="email"
        control={form.control}
        render={(props) => (
          <TextField label="Email" type="email" placeholder="Enter email" {...props} />
        )}
      />

      <Controller
        name="phone"
        control={form.control}
        render={(props) => (
          <TextField label="Phone" placeholder="Enter phone" {...props} />
        )}
      />

      <Controller
        name="gender"
        control={form.control}
        render={(props) => (
          <SelectField
            label="Gender"
            placeholder="Select gender"
            options={[
              { label: "Male", value: "male" },
              { label: "Female", value: "female" },
              { label: "Other", value: "other" },
            ]}
            {...props}
          />
        )}
      />

      <Button type="submit" disabled={createUser.isPending}>
        {createUser.isPending ? "Submitting..." : "Submit"}
      </Button>
    </form>
  );
};
```

### Available Form Field Components

| Component | Location | Usage |
|-----------|----------|-------|
| `TextField` | `@/components/form/text-field` | Text inputs, emails, passwords |
| `SelectField` | `@/components/form/select-field` | Dropdown selections |

### Creating New Form Fields

To create a new form field component, follow this pattern:

```tsx
// src/components/form/my-field.tsx
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import type {
  ControllerFieldState,
  ControllerRenderProps,
} from "react-hook-form";

type MyFieldProps = {
  label: string;
  helperText?: string;
  field: ControllerRenderProps<any, any>;
  fieldState: ControllerFieldState;
  required?: boolean;
};

export const MyField: React.FC<MyFieldProps> = ({
  label,
  field,
  fieldState,
  helperText,
  required = false,
}) => {
  const isInvalid = fieldState.invalid;
  
  return (
    <Field
      invalid={isInvalid}
      touched={fieldState.isTouched}
      dirty={fieldState.isDirty}
    >
      <FieldLabel>
        {label}
        {required && <span className="text-destructive">*</span>}
      </FieldLabel>
      
      {/* Your input component here */}
      <input {...field} />
      
      {isInvalid && <FieldError>{fieldState.error?.message}</FieldError>}
      {helperText && <FieldDescription>{helperText}</FieldDescription>}
    </Field>
  );
};
```

---

## API Integration (tRPC)

### Making API Calls

```tsx
import { api } from "@/trpc/react";

// Query (GET)
const { data, isLoading } = api.user.list.useQuery();

// Mutation (POST/PUT/DELETE)
const createUser = api.user.create.useMutation({
  onSuccess: (data) => {
    console.log("Created:", data);
  },
  onError: (error) => {
    console.error("Error:", error.message);
  },
});

// Call mutation
createUser.mutate({ name: "John" });
```

---

## Styling Guidelines

- Use TailwindCSS utility classes
- Use `cn()` helper for conditional classes:

```tsx
import { cn } from "@/lib/utils";

<div className={cn(
  "p-4 rounded-lg",
  isActive && "bg-primary text-white",
  className
)} />
```

- Follow the existing color tokens: `primary`, `secondary`, `destructive`, `muted`, etc.
