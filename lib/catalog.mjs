import {cns,cv,gi,hematology,weights} from './basics.mjs';
import {respiratory} from './respiratory.mjs';
import {gu} from './fluids.mjs';
import {drugs} from './drugs.mjs';
import {scores} from './scores.mjs';
export const modules=[
 ['cns','CNS','Kesadaran dan perfusi serebral','brain',cns],
 ['cv','Cardiovascular','Tekanan, aliran dan resistensi','heart',cv],
 ['resp','Respiratory','Gas darah, oksigenasi dan ventilasi','lungs',respiratory],
 ['gi','Gastrointestinal','Energi, protein dan nutrisi enteral','gut',gi],
 ['gu','Genitourinary','Elektrolit, diuresis dan cairan','drop',gu],
 ['heme','Hematology','Volume darah dan transfusi','blood',hematology],
 ['drug','Drug Calculator','Pengenceran, dosis dan pompa','syringe',drugs],
 ['weight','Body Weight','Berat acuan pasien dewasa','scale',weights],
 ['scores','Clinical Scores','Keparahan dan deteksi deteriorasi','list',scores]
];
export const cards=modules.flatMap(group=>group[4]);
