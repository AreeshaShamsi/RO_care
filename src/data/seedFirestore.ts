


import { doc, serverTimestamp, setDoc } from 'firebase/firestore'

import { db } from '@/firebase'
import { customers, serviceTimelines } from '@/data/customers'

export async function seedFirestoreData() {
  const timestamp = serverTimestamp()

  for (const customer of customers) {
    const customerRef = doc(db, 'customers', customer.id)
    const customerData = {
      name: customer.name,
      phone: customer.phone,
      area: customer.area,
      roUnit: customer.roUnit,
      lastService: customer.lastService,
      nextService: customer.nextService,
      technician: customer.technician,
      amcStatus: customer.amcStatus,
      dueAmount: customer.dueAmount,
      status: customer.status,
    }

    await setDoc(
      customerRef,
      {
        ...customerData,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      { merge: true },
    )

    const timelineEntries = serviceTimelines[customer.id] ?? []

    for (const entry of timelineEntries) {
      const timelineRef = doc(customerRef, 'serviceTimeline', entry.id)
      const entryData = {
        date: entry.date,
        title: entry.title,
        technician: entry.technician,
        notes: entry.notes,
        amount: entry.amount,
      }

      await setDoc(
        timelineRef,
        {
          ...entryData,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        { merge: true },
      )
    }
  }

  console.log('Firestore seeded successfully')
}
