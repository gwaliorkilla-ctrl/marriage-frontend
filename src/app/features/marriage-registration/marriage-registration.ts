import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DocumentService } from '../../core/service/documentService';
import { ApplicantService } from '../../core/service/applicantService';
import { DocumentCategory, DocumentResponse } from '../../shared/model/document-category';
import { forkJoin, of, debounceTime, distinctUntilChanged } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Component({
  selector: 'app-marriage-registration',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './marriage-registration.html',
  styleUrls: ['./marriage-registration.css']
})
export class MarriageRegistration implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private documentService = inject(DocumentService);
  private applicantService = inject(ApplicantService);
  private fb = inject(FormBuilder);

  currentCertificateCode = signal<string>('');
  requiredDocuments = signal<DocumentCategory[]>([]);
  documentsLoading = signal<boolean>(false);
  activeTab = signal<number>(0);
  isExistingRecord = signal<boolean>(false);
  checkedDocumentCodes = signal<Set<string>>(new Set());

  // Group documents dynamically by actual Category Description headline
  groupedDocuments = computed(() => {
    const docs = this.requiredDocuments();
    const map = new Map<string, DocumentCategory[]>();
    
    for (const doc of docs) {
      const categoryHeadline = doc.documentCategoryDesc || 'General Documents';
      if (!map.has(categoryHeadline)) {
        map.set(categoryHeadline, []);
      }
      map.get(categoryHeadline)!.push(doc);
    }
    return Array.from(map.entries());
  });

  registrationForm: FormGroup = this.fb.group({
    computerCode: [''],
    year: [new Date().getFullYear().toString()],
    districtName: ['इंदौर', Validators.required],
    dateOfApplication: [new Date().toISOString().substring(0, 10)],
    dueDate: [''],
    dateOfMarriage: ['', Validators.required],
    placeOfMarriage: [''],
    marriageOfficer: [''],

    // Groom Details
    groomName: [''],
    groomFatherName: [''],
    groomFatherNameHindi: [''],
    groomDob: [''],
    groomAge: [{ value: '', disabled: true }],
    groomReligion: [''],
    groomCaste: [''],
    groomNationality: ['Indian'],
    groomMarriageSequence: ['प्रथम'],
    groomChildrenCount: [0],
    groomOccupation: [''],
    groomPermanentAddress: [''],
    groomPermanentAddressHindi: [''],
    groomPresentAddress: [''],
    groomPermanentDistrict: [''],
    groomMaritalStatus: ['Unmarried'],
    groomEducation: [''],
    groomSubdivision: [''],

    // Bride Details
    brideOldName: [''],
    brideNewName: [''],
    brideFatherName: [''],
    brideDob: [''],
    brideAge: [{ value: '', disabled: true }],
    brideReligion: [''],
    brideCaste: [''],
    brideNationality: ['Indian'],
    brideOccupation: [''],
    bridePermanentAddress: [''],
    bridePresentAddress: [''],
    brideMaritalStatus: ['Unmarried'],
    brideEducation: [''],
    brideConsent: ['माता पिता एवं परिवार'],
    bridePermanentDistrict: [''],

    // Priest & Challan
    priestName: [''],
    priestFatherName: [''],
    priestAge: [''],
    priestPresentAddress: [''],
    priestPermanentAddress: [''],
    challanNo: [''],
    challanDate: [''],
    challanAmount: [0]
  });

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');
    if (code) {
      this.currentCertificateCode.set(code);
      this.fetchRequiredDocuments(code);
    }

    // Watch computer code changes: fetch applicant on typing, clear form when emptied
    this.registrationForm.get('computerCode')?.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(compCode => {
      if (!compCode || compCode.trim() === '') {
        this.onClearForm();
      } else {
        const year = this.registrationForm.get('year')?.value || new Date().getFullYear().toString();
        this.fetchApplicantDetails(compCode, year);
      }
    });
  }

  onClearForm(): void {
    this.isExistingRecord.set(false);
    this.checkedDocumentCodes.set(new Set());
    this.registrationForm.patchValue({
      dateOfApplication: new Date().toISOString().substring(0, 10),
      dueDate: '',
      dateOfMarriage: '',
      placeOfMarriage: '',
      marriageOfficer: '',
      groomName: '',
      groomFatherName: '',
      groomFatherNameHindi: '',
      groomDob: '',
      groomReligion: '',
      groomCaste: '',
      groomOccupation: '',
      groomPermanentAddress: '',
      groomPermanentAddressHindi: '',
      groomPresentAddress: '',
      groomPermanentDistrict: '',
      groomMaritalStatus: 'Unmarried',
      groomMarriageSequence: 'प्रथम',
      groomChildrenCount: 0,
      groomEducation: '',
      brideOldName: '',
      brideNewName: '',
      brideFatherName: '',
      brideDob: '',
      brideReligion: '',
      brideCaste: '',
      brideOccupation: '',
      bridePermanentAddress: '',
      bridePresentAddress: '',
      brideMaritalStatus: 'Unmarried',
      brideEducation: '',
      brideConsent: 'माता पिता एवं परिवार',
      bridePermanentDistrict: '',
      priestName: '',
      priestFatherName: '',
      priestAge: '',
      priestPresentAddress: '',
      priestPermanentAddress: '',
      challanNo: '',
      challanDate: '',
      challanAmount: 0
    }, { emitEvent: false });
  }

  fetchApplicantDetails(compCode: string, year: string): void {
    this.applicantService.getApplicant(compCode, year).subscribe({
      next: (res) => {
        if (!res) return;

        const app = res.applicant || res;
        const groom = app.groom || {};
        const bride = app.bride || {};
        const priest = app.priest || {};

        if (app) {
          this.isExistingRecord.set(true);

          // Patch form values from backend payload
          this.registrationForm.patchValue({
            districtName: app.districtCode || 'इंदौर',
            dateOfApplication: app.id?.dateOfApplication || '',
            dueDate: app.dueDate || '',
            dateOfMarriage: app.dom || '',
            placeOfMarriage: app.pom || '',
            marriageOfficer: app.markedToOfficerCode || '',
            
            // Groom
            groomName: groom.name || '',
            groomFatherName: groom.fname || '',
            groomFatherNameHindi: groom.fnameH || '',
            groomDob: groom.dob || '',
            groomReligion: groom.religion || '',
            groomCaste: groom.caste || '',
            groomOccupation: groom.occupation || '',
            groomPermanentAddress: groom.prmtAddr || '',
            groomPermanentAddressHindi: groom.prmtAddrH || '',
            groomPresentAddress: groom.presAddr || '',
            groomPermanentDistrict: groom.prmtDistrict || '',
            groomMaritalStatus: groom.status || 'Unmarried',
            groomMarriageSequence: groom.marrSno || 'प्रथम',
            groomChildrenCount: groom.nochild || 0,
            groomEducation: groom.edu || '',

            // Bride
            brideOldName: bride.name || '',
            brideNewName: bride.nameNew || '',
            brideFatherName: bride.fname || '',
            brideDob: bride.dob || '',
            brideReligion: bride.religion || '',
            brideCaste: bride.caste || '',
            brideOccupation: bride.occupation || '',
            bridePermanentAddress: bride.prmtAddr || '',
            bridePresentAddress: bride.presAddr || '',
            brideMaritalStatus: bride.status || 'Unmarried',
            brideEducation: bride.edu || '',
            brideConsent: bride.consent || '',
            bridePermanentDistrict: bride.prmtDistrict || '',

            // Priest & Challan
            priestName: priest?.name || '',
            priestFatherName: priest?.fname || '',
            priestAge: priest?.age || '',
            priestPresentAddress: priest?.presAddr || '',
            priestPermanentAddress: priest?.prmtAddr || '',
            challanNo: app.challanNo || '',
            challanDate: app.challanDate || '',
            challanAmount: app.challanAmt || 0
          }, { emitEvent: false });

          // Map fetched document codes from nested object structure: doc.id.documentCd
          if (res.documentCodes && Array.isArray(res.documentCodes)) {
            const extractedCodes = res.documentCodes.map((d: any) => d.id?.documentCd).filter(Boolean);
            this.checkedDocumentCodes.set(new Set(extractedCodes));
          }
        }
      },
      error: (err) => {
        console.error('Error fetching applicant:', err);
        this.isExistingRecord.set(false);
      }
    });
  }

  onDocumentToggle(documentCode: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    const currentSet = new Set(this.checkedDocumentCodes());
    if (isChecked) {
      currentSet.add(documentCode);
    } else {
      currentSet.delete(documentCode);
    }
    this.checkedDocumentCodes.set(currentSet);
  }

  isDocumentChecked(documentCode: string): boolean {
    return this.checkedDocumentCodes().has(documentCode);
  }

  fetchRequiredDocuments(code: string): void {
    this.documentsLoading.set(true);
    this.documentService.getDocumentCategories(code).subscribe({
      next: (docs) => {
        if (!docs || docs.length === 0) {
          this.requiredDocuments.set([]);
          this.documentsLoading.set(false);
          return;
        }

        const detailRequests = docs.map(doc => 
          this.documentService.getDocumentDescription(doc.id.documentCode).pipe(
            map(responseObj => ({ ...doc, documentDesc: responseObj })),
            catchError(() => of({ 
              ...doc, 
              documentDesc: { 
                documentCode: doc.id.documentCode, 
                documentDesc: 'Document description unavailable', 
                mdate: '', mtime: '', muser: '' 
              } as DocumentResponse 
            }))
          )
        );

        forkJoin(detailRequests).subscribe({
          next: (detailedDocs) => {
            this.requiredDocuments.set(detailedDocs);
            this.documentsLoading.set(false);
          },
          error: () => {
            this.requiredDocuments.set(docs);
            this.documentsLoading.set(false);
          }
        });
      },
      error: (err) => {
        console.error('Failed to fetch required documents', err);
        this.documentsLoading.set(false);
      }
    });
  }

  onSave(): void {
    if (this.registrationForm.valid) {
      const val = this.registrationForm.getRawValue();

      const payload = {
        applicant: {
          id: {
            compCode: val.computerCode || '0',
            dateOfApplication: val.dateOfApplication
          },
          certificateCode: this.currentCertificateCode(),
          dom: val.dateOfMarriage,
          pom: val.placeOfMarriage,
          challanNo: val.challanNo,
          challanDate: val.challanDate,
          challanAmt: Number(val.challanAmount),
          districtCode: val.districtName,
          subdivisionCd: "4",
          samCentreCd: null,
          groom: {
            name: val.groomName,
            fname: val.groomFatherName,
            dob: val.groomDob,
            age: 29,
            religion: val.groomReligion,
            caste: val.groomCaste,
            occupation: val.groomOccupation,
            nationality: val.groomNationality,
            presAddr: val.groomPresentAddress,
            prmtAddr: val.groomPermanentAddress,
            status: val.groomMaritalStatus,
            rel: null,
            edu: val.groomEducation,
            ageAsonAppl: 62,
            consent: null,
            marrSno: null,
            nochild: null,
            status1: null,
            prmtDistrict: val.groomPermanentDistrict,
            affidavitName: null,
            affidavitFname: null,
            affidavitDob: null,
            affidavitAge: null,
            affidavitReligion: null,
            affidavitCast: null,
            affidavitOccupation: null,
            affidavitPresAddr: "NIL",
            affidavitPrmtAddr: "NIL",
            sdoReport: "Positive",
            sdoRepDt: val.dateOfApplication,
            spReport: null,
            spRepDt: null,
            fnameH: val.groomFatherNameHindi,
            prmtAddrH: val.groomPermanentAddressHindi
          },
          bride: {
            name: val.brideOldName,
            fname: val.brideFatherName,
            dob: val.brideDob,
            age: 26,
            religion: val.brideReligion,
            caste: val.brideCaste,
            nationality: "INDIAN",
            occupation: val.brideOccupation,
            presAddr: val.bridePresentAddress,
            prmtAddr: val.bridePermanentAddress,
            status: val.brideMaritalStatus,
            rel: null,
            edu: val.brideEducation,
            ageAsonAppl: 59,
            nameNew: val.brideNewName,
            consent: null,
            marrSno: null,
            nochild: null,
            status1: null,
            prmtDistrict: val.bridePermanentDistrict,
            affidavitName: null,
            affidavitFname: null,
            affidavitDob: null,
            affidavitAge: null,
            affidavitReligion: null,
            affidavitCast: null,
            affidavitOccupation: null,
            affidavitPresAddr: null,
            affidavitPrmtAddr: null,
            sdoReport: "",
            sdoRepDt: "1900-01-01",
            spReport: null,
            spRepDt: null,
            fnameH: "Jh fnus'kpUnz tks'kh",
            prmtAddrH: "83 xk;=h uxj] bUnkSJ"
          },
          priest: null,
          markedToOfficerCode: val.marriageOfficer,
          dueDate: val.dueDate,
          status: "3",
          dispatchNo: "1223 Pg Vol ",
          dispatchDate: val.dateOfApplication,
          issuedOfficerCode: null,
          statusReason: "",
          applCollectionDate: null,
          courtHearingDt: null,
          pageNo: null,
          volumeNo: null,
          custom: null,
          pressRelDt: null,
          ambNocDt: "1900-01-01",
          othDistMoffDt: "1900-01-01",
          ambNocStatus: "",
          othDistMoffRep: "",
          placem: val.placeOfMarriage,
          mdate: val.dateOfApplication,
          mtime: "11:46:45",
          muser: "Anita"
        },
        documentCodes: Array.from(this.checkedDocumentCodes()).map(code => ({
          id: {
            compCd: val.computerCode,
            dateOfApplication: val.dateOfApplication,
            documentCd: code
          },
          certificateCd: this.currentCertificateCode(),
          samCentreCd: "1"
        })),
        certificateCd: this.currentCertificateCode(),
        samCentreCd: "1"
      };

      this.applicantService.saveApplicant(payload).subscribe({
        next: () => alert('Applicant Saved/Updated Successfully!'),
        error: (err) => console.error('Error saving applicant:', err)
      });
    }
  }

  setTab(index: number): void {
    this.activeTab.set(index);
  }

  onPrintReceipt(): void {
    window.print();
  }

  onExit(): void {
    this.router.navigate(['/dashboard']);
  }
}