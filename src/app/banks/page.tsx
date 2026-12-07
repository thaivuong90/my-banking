"use client";

import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { BankForm } from "@/components/BankForm";
import { Modal } from "@/components/Modal";
import { createBank, deleteBank, updateBank } from "@/lib/data";
import type { Bank } from "@/lib/types";

export default function BanksPage() {
  const { user, banks, accounts, loading, error } = useApp();
  const [editing, setEditing] = useState<Bank | "new" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleDelete(bank: Bank) {
    if (!confirm(`Delete bank "${bank.name}"?`)) return;
    setActionError(null);
    try {
      await deleteBank(user.uid, bank.id);
    } catch (e) {
      setActionError((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Banks</h1>
        <button className="btn-primary" onClick={() => setEditing("new")}>Add bank</button>
      </div>

      {(error || actionError) && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{actionError ?? error}</p>
      )}

      <div className="card divide-y divide-slate-100">
        {loading ? (
          <p className="p-6 text-slate-500">Loading…</p>
        ) : banks.length === 0 ? (
          <p className="p-6 text-slate-500">No banks yet. Add your first bank.</p>
        ) : (
          banks.map((bank) => {
            const count = accounts.filter((a) => a.bankId === bank.id).length;
            return (
              <div key={bank.id} className="flex items-center gap-4 p-4">
                <div className="flex-1">
                  <p className="font-medium">{bank.name}</p>
                  <p className="text-sm text-slate-500">
                    {count} savings account{count === 1 ? "" : "s"}
                  </p>
                </div>
                <button className="btn-secondary" onClick={() => setEditing(bank)}>Edit</button>
                <button className="btn-danger" onClick={() => handleDelete(bank)}>Delete</button>
              </div>
            );
          })
        )}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "Add bank" : "Edit bank"} onClose={() => setEditing(null)}>
          <BankForm
            initial={editing === "new" ? undefined : editing}
            existingNames={banks.map((b) => b.name)}
            onCancel={() => setEditing(null)}
            onSubmit={async (input) => {
              if (editing === "new") await createBank(user.uid, input);
              else await updateBank(editing.id, input);
              setEditing(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
