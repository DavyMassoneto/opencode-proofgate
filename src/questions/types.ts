export type QuestionKind = "predicate"

export interface PredicateCriteria {
  true: string
  false: string
}

export interface PredicateQuestion {
  type: QuestionKind
  name: string
  instructions: string
  criteria: PredicateCriteria
}

export interface QuestionCatalog {
  shell: ReadonlyArray<PredicateQuestion>
  edit: ReadonlyArray<PredicateQuestion>
  verify: ReadonlyArray<PredicateQuestion>
  idle: ReadonlyArray<PredicateQuestion>
}
