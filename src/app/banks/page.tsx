"use client";

import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { BankForm } from "@/components/BankForm";
import { BankImport } from "@/components/BankImport";
import { BankLogo } from "@/components/BankLogo";
import { Modal } from "@/components/Modal";
import { createBank, createBanks, deleteBank, updateBank } from "@/lib/data";
import type { Bank } from "@/lib/types";

export default function BanksPage() {
  const { user, banks, accounts, loading, error } = useApp();
  const [editing, setEditing] = useState<Bank | "new" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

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
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-semibold">Banks</h1>
        <button className="btn-secondary" onClick={() => setImporting(true)}>Add Vietnamese banks</button>
        <button className="btn-primary" onClick={() => setEditing("new")}>Add bank</button>
      </div>

      {(error || actionError) && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{actionError ?? error}</p>
      )}

      <div className="card divide-y divide-slate-100">
        {loading ? (
          <p className="p-6 text-slate-500">Loading…</p>
        ) : banks.length === 0 ? (
          <p className="p-6 text-slate-500">
            No banks yet. Use <b>Add Vietnamese banks</b> to pick from the list, or <b>Add bank</b> for any other.
          </p>
        ) : (
          banks.map((bank) => {
            const count = accounts.filter((a) => a.bankId === bank.id).length;
            return (
              <div key={bank.id} className="flex items-center gap-3 p-4 sm:gap-4">
                <BankLogo name={bank.name} logoUrl={bank.logoUrl} />
                <div className="min-w-0 flex-1">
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

      {importing && (
        <Modal title="Add Vietnamese banks" onClose={() => setImporting(false)}>
          <BankImport
            existing={banks}
            onCancel={() => setImporting(false)}
            onSubmit={async (inputs) => {
              await createBanks(user.uid, inputs);
              setImporting(false);
            }}
          />
        </Modal>
      )}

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
