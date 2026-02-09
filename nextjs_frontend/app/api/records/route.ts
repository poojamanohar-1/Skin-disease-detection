import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const RECORDS_FILE = path.join(process.cwd(), 'data', 'records.json');

interface PatientRecord {
  id: string;
  userEmail: string;
  patientName: string;
  age: number;
  gender: string;
  phoneNumber: string;
  medications: string;
  allergies: string;
  prediction: string;
  confidence: number;
  description: string;
  recommendations: string[];
  date: string;
}

function getRecords(): PatientRecord[] {
  try {
    if (fs.existsSync(RECORDS_FILE)) {
      const data = fs.readFileSync(RECORDS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Error reading records:', e);
  }
  return [];
}

function saveRecords(records: PatientRecord[]) {
  const dir = path.dirname(RECORDS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(RECORDS_FILE, JSON.stringify(records, null, 2));
}

// GET - fetch records for a user
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');

  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 400 });
  }

  const records = getRecords();
  const userRecords = records.filter(r => r.userEmail === email);

  // Sort by date, newest first
  userRecords.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return NextResponse.json({ success: true, records: userRecords });
}

// POST - save a new record
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const record: PatientRecord = {
      id: Date.now().toString(),
      userEmail: body.userEmail,
      patientName: body.patientName,
      age: body.age,
      gender: body.gender,
      phoneNumber: body.phoneNumber,
      medications: body.medications || 'None',
      allergies: body.allergies || 'None',
      prediction: body.prediction,
      confidence: body.confidence,
      description: body.description,
      recommendations: body.recommendations || [],
      date: new Date().toISOString(),
    };

    const records = getRecords();
    records.push(record);
    saveRecords(records);

    return NextResponse.json({ success: true, record });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save record' },
      { status: 500 }
    );
  }
}
