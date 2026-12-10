export interface ValidationErrorItem {
  controlName: string;
  label: string;
  reason: string;
  tab?: number;
}

export const MARRIAGE_FIELD_META: Record<string, { label: string; tab?: number }> = {
  computerCode: { label: 'Computer Code' },
  year: { label: 'Year' },
  districtName: { label: 'District Name' },
  dateOfApplication: { label: 'Date Of Application' },
  dueDate: { label: 'Due Date' },
  dateOfMarriage: { label: 'Date Of Marriage' },
  placeOfMarriage: { label: 'Place Of Marriage' },
  marriageOfficer: { label: 'Marriage Officer' },
  subdivisionCd: { label: 'Subdivision', tab: 0 },

  groomName: { label: 'Groom Name', tab: 0 },
  groomFatherName: { label: "Groom's Father Name", tab: 0 },
  groomFatherNameHindi: { label: 'Groom Father Name in Hindi', tab: 0 },
  groomDob: { label: 'Groom Date Of Birth', tab: 0 },
  groomAge: { label: 'Groom Age', tab: 0 },
  groomReligion: { label: 'Groom Religion', tab: 0 },
  groomCaste: { label: 'Groom Caste', tab: 0 },
  groomNationality: { label: 'Groom Nationality', tab: 0 },
  groomMarriageSequence: { label: 'Groom Marriage Sequence', tab: 0 },
  groomChildrenCount: { label: 'Groom No. Of Children', tab: 0 },
  groomOccupation: { label: 'Groom Occupation', tab: 0 },
  groomPermanentAddress: { label: 'Groom Permanent Address', tab: 0 },
  groomPermanentAddressHindi: { label: 'Groom Permanent Address (Hindi)', tab: 0 },
  groomPresentAddress: { label: 'Groom Present Address', tab: 0 },
  groomPermanentDistrict: { label: 'Groom Permanent District', tab: 0 },
  groomMaritalStatus: { label: 'Groom Marital Status', tab: 0 },
  groomEducation: { label: 'Groom Education', tab: 0 },

  brideOldName: { label: 'Bride Name (OLD)', tab: 1 },
  brideNewName: { label: 'Bride Name (NEW)', tab: 1 },
  brideFatherName: { label: "Bride's Father Name", tab: 1 },
  brideFatherNameHindi: { label: 'Bride Father Name in Hindi', tab: 1 },
  brideDob: { label: 'Bride Date Of Birth', tab: 1 },
  brideAge: { label: 'Bride Age', tab: 1 },
  brideReligion: { label: 'Bride Religion', tab: 1 },
  brideCaste: { label: 'Bride Caste', tab: 1 },
  brideNationality: { label: 'Bride Nationality', tab: 1 },
  brideOccupation: { label: 'Bride Occupation', tab: 1 },
  bridePermanentAddress: { label: 'Bride Permanent Address', tab: 1 },
  bridePermanentAddressHindi: { label: 'Bride Permanent Address (Hindi)', tab: 1 },
  bridePresentAddress: { label: 'Bride Present Address', tab: 1 },
  brideMaritalStatus: { label: 'Bride Marital Status', tab: 1 },
  brideEducation: { label: 'Bride Education', tab: 1 },
  brideConsent: { label: 'Consent for Bride', tab: 1 },
  bridePermanentDistrict: { label: 'Bride Permanent District', tab: 1 },

  priestName: { label: 'Priest Name', tab: 2 },
  priestFatherName: { label: "Priest's Father Name", tab: 2 },
  priestAge: { label: 'Priest Age', tab: 2 },
  priestPresentAddress: { label: 'Priest Present Address', tab: 2 },
  priestPermanentAddress: { label: 'Priest Permanent Address', tab: 2 },
  challanNo: { label: 'Challan No', tab: 2 },
  challanDate: { label: 'Challan Date', tab: 2 },
  challanAmount: { label: 'Challan Amount', tab: 2 }
};