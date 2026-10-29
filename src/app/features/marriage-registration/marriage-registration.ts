import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DocumentService } from '../../core/service/documentService';
import { DocumentCategory, DocumentResponse } from '../../shared/model/document-category';
import { forkJoin, of } from 'rxjs';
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
  private fb = inject(FormBuilder);

  currentCertificateCode = signal<string>('');
  requiredDocuments = signal<DocumentCategory[]>([]);
  documentsLoading = signal<boolean>(false);
  activeTab = signal<number>(0);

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
    districtName: ['इंदौर', Validators.required],
    dateOfApplication: [new Date().toISOString().substring(0, 10)],
    dueDate: [''],
    dateOfMarriage: ['', Validators.required],
    placeOfMarriage: [''],
    marriageOfficer: [''],
    computerCode: ['340'],
    year: ['2026'],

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

    // Bride Affidavit
    brideAffidavitName: [''],
    brideAffidavitRelation: [''],
    brideAffidavitFatherHusbandName: [''],
    brideAffidavitOccupation: [''],
    brideAffidavitDob: [''],
    brideAffidavitAge: [{ value: '', disabled: true }],
    brideAffidavitPresentAddress: [''],
    brideAffidavitReligion: [''],
    brideAffidavitCaste: [''],
    brideAffidavitPermanentAddress: [''],

    // Priest & Challan
    priestName: [''],
    priestFatherName: [''],
    priestAge: [''],
    priestPresentAddress: [''],
    priestPermanentAddress: [''],
    challanNo: [''],
    challanDate: [''],
    challanAmount: ['']
  });

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');
    if (code) {
      this.currentCertificateCode.set(code);
      this.fetchRequiredDocuments(code);
    }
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

        // Fetch detailed document text for each document code in parallel
        const detailRequests = docs.map(doc => 
          this.documentService.getDocumentDescription(doc.id.documentCode).pipe(
            map(responseObj => ({ ...doc, documentDesc: responseObj })),
            catchError(() => of({ 
              ...doc, 
              documentDesc: { 
                documentCode: doc.id.documentCode, 
                documentDesc: 'Document description unavailable', 
                mdate: '', 
                mtime: '', 
                muser: '' 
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

  setTab(index: number): void {
    this.activeTab.set(index);
    console.log(this.groupedDocuments());
  }

  onSave(): void {
    if (this.registrationForm.valid) {
      console.log('Form Data:', this.registrationForm.getRawValue());
      alert('Application Saved Successfully!');
    }
  }

  onPrintReceipt(): void {
    window.print();
  }

  onExit(): void {
    this.router.navigate(['/dashboard']);
  }
}