/**
 * TranslationTests - Suite de tests para validación de traducciones
 */

import i18n from '../../../i18n';
import { SupportedLanguage, RTL_LANGUAGES, I18NNamespace } from '../../../i18n/types/i18n.types';
import { Test, TestExecutionContext } from '../framework/TestSuite';

export class TranslationTests {
  private supportedLanguages: SupportedLanguage[];
  private rtlLanguages: typeof RTL_LANGUAGES;
  private namespaces: I18NNamespace[];

  constructor() {
    this.supportedLanguages = ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'] as SupportedLanguage[];
    this.rtlLanguages = ['ar', 'he', 'fa'];
    this.namespaces = ['common', 'navigation', 'forms', 'validation', 'ui', 'inventory', 'reports', 'settings', 'auth', 'alerts', 'units', 'dashboard', 'mobile', 'errors', 'warnings', 'success'] as I18NNamespace[];
  }

  public getTests(): Test[] {
    return [
      // Test de completitud de traducciones
      this.createTranslationCompletenessTest(),
      
      // Test de claves duplicadas
      this.createDuplicateKeysTest(),
      
      // Test de traducciones vacías
      this.createEmptyTranslationsTest(),
      
      // Test de interpolación de variables
      this.createInterpolationTest(),
      
      // Test de pluralización
      this.createPluralizationTest(),
      
      // Test de HTML en traducciones
      this.createHTMLInTranslationsTest(),
      
      // Test de consistencia entre idiomas
      this.createConsistencyTest(),
      
      // Test de caracteres especiales
      this.createSpecialCharactersTest(),
      
      // Test de métricas de longitud
      this.createLengthMetricsTest(),
      
      // Test de namespaces faltantes
      this.createMissingNamespacesTest(),
    ];
  }

  /**
   * Test de completitud de traducciones - Verifica que todas las claves tengan traducción
   */
  private createTranslationCompletenessTest() {
    return Test.createTest(
      'translation-completeness',
      'Completitud de Traducciones',
      'Verifica que todas las claves de traducción estén presentes en todos los idiomas soportados',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const missingKeys: Array<{ namespace: string; key: string; expectedIn: string[] }> = [];
        const emptyKeys: Array<{ namespace: string; key: string; value: string }> = [];
        
        // Obtener todas las claves del idioma de referencia (español)
        const referenceLanguage = 'es';
        i18n.changeLanguage(referenceLanguage);
        
        // Esperar a que las traducciones se carguen
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const referenceKeys = new Set<string>();
        
        // Recopilar todas las claves del idioma de referencia
        for (const namespace of this.namespaces) {
          try {
            const translation = i18n.getFixedT(referenceLanguage)(namespace);
            const keys = this.extractTranslationKeys(translation);
            keys.forEach(key => referenceKeys.add(`${namespace}.${key}`));
          } catch (error) {
            // Namespace puede no existir
            continue;
          }
        }
        
        // Verificar cada idioma soportado
        for (const language of this.supportedLanguages) {
          i18n.changeLanguage(language);
          await new Promise(resolve => setTimeout(resolve, 50));
          
          for (const namespace of this.namespaces) {
            try {
              const translation = i18n.getFixedT(language)(namespace);
              
              // Verificar claves presentes en el idioma de referencia
              referenceKeys.forEach(refKey => {
                const [ns, key] = refKey.split('.');
                if (ns !== namespace) return;
                
                try {
                  const value = translation(key);
                  if (!value || value.trim() === '') {
                    emptyKeys.push({ namespace, key, value: value || '' });
                  }
                } catch (error) {
                  missingKeys.push({ 
                    namespace, 
                    key, 
                    expectedIn: [referenceLanguage] 
                  });
                }
              });
              
            } catch (error) {
              // Namespace no existe, continuar
            }
          }
        }
        
        const duration = Date.now() - startTime;
        const totalMissing = missingKeys.length;
        const totalEmpty = emptyKeys.length;
        const hasIssues = totalMissing > 0 || totalEmpty > 0;
        
        return {
          id: `translation-completeness-${context.language}`,
          name: 'Completitud de Traducciones',
          passed: !hasIssues,
          duration,
          error: hasIssues ? 
            `Traducciones incompletas: ${totalMissing} claves faltantes, ${totalEmpty} claves vacías` : undefined,
          warnings: totalMissing === 0 && totalEmpty > 0 ? 
            [`${totalEmpty} claves con valores vacíos encontradas`] : undefined,
          metadata: {
            totalKeys: referenceKeys.size,
            missingKeys: totalMissing,
            emptyKeys: totalEmpty,
            languagesChecked: this.supportedLanguages,
            namespacesChecked: this.namespaces,
          },
        };
      },
      {
        critical: true,
        namespace: 'common',
      }
    );
  }

  /**
   * Test de claves duplicadas - Detecta traducciones duplicadas
   */
  private createDuplicateKeysTest() {
    return Test.createTest(
      'duplicate-keys',
      'Claves Duplicadas',
      'Detecta claves de traducción duplicadas dentro del mismo namespace',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const duplicates: Array<{ namespace: string; key: string; occurrences: number }> = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        for (const namespace of this.namespaces) {
          try {
            const translation = i18n.getFixedT(context.language)(namespace);
            const keys = this.extractTranslationKeys(translation);
            const keyCounts = new Map<string, number>();
            
            keys.forEach(key => {
              keyCounts.set(key, (keyCounts.get(key) || 0) + 1);
            });
            
            keyCounts.forEach((count, key) => {
              if (count > 1) {
                duplicates.push({ namespace, key, occurrences: count });
              }
            });
            
          } catch (error) {
            // Namespace no existe, continuar
          }
        }
        
        const duration = Date.now() - startTime;
        const hasDuplicates = duplicates.length > 0;
        
        return {
          id: `duplicate-keys-${context.language}`,
          name: 'Claves Duplicadas',
          passed: !hasDuplicates,
          duration,
          error: hasDuplicates ? 
            `${duplicates.length} claves duplicadas encontradas` : undefined,
          warnings: duplicates.slice(0, 5).map(d => 
            `Clave "${d.key}" duplicada ${d.occurrences} veces en namespace "${d.namespace}"`
          ),
          metadata: {
            duplicates,
            totalNamespaces: this.namespaces.length,
            language: context.language,
          },
        };
      },
      {
        namespace: 'common',
      }
    );
  }

  /**
   * Test de traducciones vacías - Verifica valores no vacíos
   */
  private createEmptyTranslationsTest() {
    return Test.createTest(
      'empty-translations',
      'Traducciones Vacías',
      'Verifica que no haya traducciones con valores vacíos o solo espacios en blanco',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const emptyTranslations: Array<{ namespace: string; key: string }> = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        for (const namespace of this.namespaces) {
          try {
            const translation = i18n.getFixedT(context.language)(namespace);
            const keys = this.extractTranslationKeys(translation);
            
            keys.forEach(key => {
              try {
                const value = translation(key);
                if (!value || value.trim() === '') {
                  emptyTranslations.push({ namespace, key });
                }
              } catch (error) {
                // Clave no encontrada, omitir
              }
            });
            
          } catch (error) {
            // Namespace no existe, continuar
          }
        }
        
        const duration = Date.now() - startTime;
        const hasEmpty = emptyTranslations.length > 0;
        
        return {
          id: `empty-translations-${context.language}`,
          name: 'Traducciones Vacías',
          passed: !hasEmpty,
          duration,
          error: hasEmpty ? 
            `${emptyTranslations.length} traducciones vacías encontradas` : undefined,
          warnings: hasEmpty ? 
            emptyTranslations.slice(0, 10).map(t => 
              `Traducción vacía: "${t.namespace}.${t.key}"`
            ) : undefined,
          metadata: {
            emptyTranslations,
            totalChecked: this.namespaces.length,
            language: context.language,
          },
        };
      },
      {
        critical: true,
        namespace: 'common',
      }
    );
  }

  /**
   * Test de interpolación - Verifica variables de interpolación
   */
  private createInterpolationTest() {
    return Test.createTest(
      'interpolation-test',
      'Interpolación de Variables',
      'Verifica que las interpolaciones funcionen correctamente',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const interpolationErrors: Array<{ namespace: string; key: string; error: string }> = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Testear algunas interpolaciones comunes
        const testCases = [
          { ns: 'common', key: 'greeting', params: { name: 'Usuario' } },
          { ns: 'forms', key: 'requiredField', params: { fieldName: 'Nombre' } },
          { ns: 'validation', key: 'minLength', params: { min: 5 } },
          { ns: 'navigation', key: 'backTo', params: { page: 'Dashboard' } },
        ];
        
        for (const testCase of testCases) {
          try {
            const translation = i18n.getFixedT(context.language)(testCase.ns);
            const value = translation(testCase.key, testCase.params);
            
            // Verificar que la interpolación no contenga placeholders sin resolver
            const unresolvedPlaceholders = value.match(/\{\{?\w+\}?\}/g);
            if (unresolvedPlaceholders && unresolvedPlaceholders.length > 0) {
              interpolationErrors.push({
                namespace: testCase.ns,
                key: testCase.key,
                error: `Placeholders sin resolver: ${unresolvedPlaceholders.join(', ')}`,
              });
            }
            
          } catch (error) {
            // Error al acceder a la traducción
          }
        }
        
        const duration = Date.now() - startTime;
        const hasErrors = interpolationErrors.length > 0;
        
        return {
          id: `interpolation-${context.language}`,
          name: 'Interpolación de Variables',
          passed: !hasErrors,
          duration,
          error: hasErrors ? 
            `${interpolationErrors.length} errores de interpolación` : undefined,
          warnings: interpolationErrors.map(e => 
            `${e.namespace}.${e.key}: ${e.error}`
          ),
          metadata: {
            interpolationErrors,
            testCases,
            language: context.language,
          },
        };
      },
      {
        namespace: 'common',
      }
    );
  }

  /**
   * Test de pluralización - Verifica reglas de pluralización
   */
  private createPluralizationTest() {
    return Test.createTest(
      'pluralization-test',
      'Pluralización',
      'Verifica que las reglas de pluralización funcionen correctamente',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const pluralizationErrors: Array<{ namespace: string; key: string; error: string }> = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Testear pluralizaciones para diferentes cantidades
        const pluralCases = [0, 1, 2, 5, 10, 100];
        const testKeys = ['items', 'count', 'results', 'messages'];
        
        for (const key of testKeys) {
          for (const count of pluralCases) {
            try {
              const translation = i18n.getFixedT(context.language)('common');
              const value = translation(key, { count });
              
              // Verificar que no haya placeholders sin resolver
              const unresolved = value.match(/\{\{?count\}?\}/g);
              if (unresolved && unresolved.length > 0) {
                pluralizationErrors.push({
                  namespace: 'common',
                  key,
                  error: `Pluralización no resuelta para count=${count}`,
                });
              }
              
            } catch (error) {
              // Clave no encontrada, omitir
            }
          }
        }
        
        const duration = Date.now() - startTime;
        const hasErrors = pluralizationErrors.length > 0;
        
        return {
          id: `pluralization-${context.language}`,
          name: 'Pluralización',
          passed: !hasErrors,
          duration,
          error: hasErrors ? 
            `${pluralizationErrors.length} errores de pluralización` : undefined,
          warnings: pluralizationErrors.slice(0, 5).map(e => 
            `${e.namespace}.${e.key}: ${e.error}`
          ),
          metadata: {
            pluralizationErrors,
            testCases: pluralCases.length,
            language: context.language,
          },
        };
      },
      {
        namespace: 'common',
      }
    );
  }

  /**
   * Test de HTML en traducciones - Verifica seguridad HTML
   */
  private createHTMLInTranslationsTest() {
    return Test.createTest(
      'html-translations',
      'HTML en Traducciones',
      'Verifica que el HTML en traducciones sea seguro y válido',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const htmlIssues: Array<{ namespace: string; key: string; issue: string }> = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        for (const namespace of this.namespaces) {
          try {
            const translation = i18n.getFixedT(context.language)(namespace);
            const keys = this.extractTranslationKeys(translation);
            
            keys.forEach(key => {
              try {
                const value = translation(key);
                
                // Verificar HTML básico
                if (value.includes('<') && value.includes('>')) {
                  // Verificar etiquetas permitidas
                  const allowedTags = ['br', 'strong', 'b', 'i', 'em', 'p', 'a', 'span'];
                  const disallowedTags = value.match(/<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g);
                  
                  if (disallowedTags) {
                    const tagNames = disallowedTags.map(tag => tag.match(/<\/?([a-zA-Z][a-zA-Z0-9]*)/)?.[1]).filter(Boolean);
                    const invalidTags = tagNames.filter(tag => !allowedTags.includes(tag!));
                    
                    if (invalidTags.length > 0) {
                      htmlIssues.push({
                        namespace,
                        key,
                        issue: `Etiquetas HTML no permitidas: ${invalidTags.join(', ')}`,
                      });
                    }
                  }
                  
                  // Verificar atributos peligrosos
                  const dangerousAttributes = value.match(/\s(on\w+=|href=['"]javascript:)/g);
                  if (dangerousAttributes) {
                    htmlIssues.push({
                      namespace,
                      key,
                      issue: `Atributos peligrosos encontrados: ${dangerousAttributes.join(', ')}`,
                    });
                  }
                }
                
              } catch (error) {
                // Error al acceder a la traducción
              }
            });
            
          } catch (error) {
            // Namespace no existe, continuar
          }
        }
        
        const duration = Date.now() - startTime;
        const hasIssues = htmlIssues.length > 0;
        
        return {
          id: `html-translations-${context.language}`,
          name: 'HTML en Traducciones',
          passed: !hasIssues,
          duration,
          error: hasIssues ? 
            `${htmlIssues.length} problemas de HTML encontrados` : undefined,
          warnings: htmlIssues.slice(0, 10).map(issue => 
            `${issue.namespace}.${issue.key}: ${issue.issue}`
          ),
          metadata: {
            htmlIssues,
            totalChecked: this.namespaces.length,
            language: context.language,
          },
        };
      },
      {
        namespace: 'common',
      }
    );
  }

  /**
   * Test de consistencia - Verifica consistencia entre idiomas
   */
  private createConsistencyTest() {
    return Test.createTest(
      'consistency-test',
      'Consistencia entre Idiomas',
      'Verifica que las traducciones sean consistentes entre idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const inconsistencies: Array<{ 
          namespace: string; 
          key: string; 
          values: Record<string, string> 
        }> = [];
        
        // Comparar con idioma de referencia (español)
        const referenceLanguage = 'es';
        if (context.language === referenceLanguage) {
          return {
            id: `consistency-${context.language}`,
            name: 'Consistencia entre Idiomas',
            passed: true,
            duration: Date.now() - startTime,
            warnings: ['No se puede verificar consistencia en idioma de referencia'],
          };
        }
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        for (const namespace of this.namespaces) {
          try {
            const refTranslation = i18n.getFixedT(referenceLanguage)(namespace);
            const currentTranslation = i18n.getFixedT(context.language)(namespace);
            const refKeys = this.extractTranslationKeys(refTranslation);
            
            refKeys.forEach(key => {
              try {
                const refValue = refTranslation(key);
                const currentValue = currentTranslation(key);
                
                // Verificar consistencia básica (mismo número de placeholders)
                const refPlaceholders = this.extractPlaceholders(refValue);
                const currentPlaceholders = this.extractPlaceholders(currentValue);
                
                if (refPlaceholders.length !== currentPlaceholders.length) {
                  inconsistencies.push({
                    namespace,
                    key,
                    values: {
                      [referenceLanguage]: refValue,
                      [context.language]: currentValue,
                    },
                  });
                }
                
              } catch (error) {
                // Clave no encontrada en uno de los idiomas
              }
            });
            
          } catch (error) {
            // Namespace no existe, continuar
          }
        }
        
        const duration = Date.now() - startTime;
        const hasInconsistencies = inconsistencies.length > 0;
        
        return {
          id: `consistency-${context.language}`,
          name: 'Consistencia entre Idiomas',
          passed: !hasInconsistencies,
          duration,
          error: hasInconsistencies ? 
            `${inconsistencies.length} inconsistencias encontradas` : undefined,
          warnings: hasInconsistencies ? 
            inconsistencies.slice(0, 5).map(inc => 
              `${inc.namespace}.${inc.key}: Mismas variables de interpolación`
            ) : undefined,
          metadata: {
            inconsistencies,
            referenceLanguage,
            language: context.language,
            namespacesChecked: this.namespaces.length,
          },
        };
      },
      {
        namespace: 'common',
      }
    );
  }

  /**
   * Test de caracteres especiales - Verifica manejo de caracteres especiales
   */
  private createSpecialCharactersTest() {
    return Test.createTest(
      'special-characters',
      'Caracteres Especiales',
      'Verifica que los caracteres especiales se manejen correctamente',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const characterIssues: Array<{ namespace: string; key: string; issue: string }> = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Caracteres especiales por idioma
        const specialCharsByLanguage: Record<string, string[]> = {
          'zh': ['中文', '测试', '语言'],
          'ja': ['日本語', 'テスト', '言語'],
          'ar': ['العربية', 'اختبار', 'لغة'],
          'he': ['עברית', 'בדיקה', 'שפה'],
          'ru': ['Русский', 'тест', 'язык'],
          'de': ['Deutsch', 'Test', 'Sprache'],
          'fr': ['Français', 'test', 'langue'],
        };
        
        const specialChars = specialCharsByLanguage[context.language] || [];
        
        for (const namespace of this.namespaces) {
          try {
            const translation = i18n.getFixedT(context.language)(namespace);
            const keys = this.extractTranslationKeys(translation);
            
            keys.forEach(key => {
              try {
                const value = translation(key);
                
                // Verificar caracteres de control
                const controlChars = value.match(/[\x00-\x1F\x7F-\x9F]/g);
                if (controlChars) {
                  characterIssues.push({
                    namespace,
                    key,
                    issue: `Caracteres de control encontrados: ${controlChars.join(', ')}`,
                  });
                }
                
                // Verificar encoding básico
                try {
                  new TextEncoder().encode(value);
                } catch (error) {
                  characterIssues.push({
                    namespace,
                    key,
                    issue: 'Problema de encoding UTF-8',
                  });
                }
                
              } catch (error) {
                // Error al acceder a la traducción
              }
            });
            
          } catch (error) {
            // Namespace no existe, continuar
          }
        }
        
        const duration = Date.now() - startTime;
        const hasIssues = characterIssues.length > 0;
        
        return {
          id: `special-characters-${context.language}`,
          name: 'Caracteres Especiales',
          passed: !hasIssues,
          duration,
          error: hasIssues ? 
            `${characterIssues.length} problemas con caracteres especiales` : undefined,
          warnings: characterIssues.slice(0, 5).map(issue => 
            `${issue.namespace}.${issue.key}: ${issue.issue}`
          ),
          metadata: {
            characterIssues,
            specialChars,
            totalChecked: this.namespaces.length,
            language: context.language,
          },
        };
      },
      {
        namespace: 'common',
      }
    );
  }

  /**
   * Test de métricas de longitud - Verifica longitudes razonables
   */
  private createLengthMetricsTest() {
    return Test.createTest(
      'length-metrics',
      'Métricas de Longitud',
      'Verifica que las traducciones tengan longitudes razonables',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const lengthIssues: Array<{ 
          namespace: string; 
          key: string; 
          length: number; 
          issue: string 
        }> = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        for (const namespace of this.namespaces) {
          try {
            const translation = i18n.getFixedT(context.language)(namespace);
            const keys = this.extractTranslationKeys(translation);
            
            keys.forEach(key => {
              try {
                const value = translation(key);
                const length = value.length;
                
                // Verificar longitudes extremas
                if (length === 0) {
                  lengthIssues.push({
                    namespace,
                    key,
                    length,
                    issue: 'Traducción vacía',
                  });
                } else if (length > 500) {
                  lengthIssues.push({
                    namespace,
                    key,
                    length,
                    issue: 'Traducción muy larga (>500 caracteres)',
                  });
                } else if (length > 1 && length < 3 && !['a', 'i', 'o'].includes(value)) {
                  lengthIssues.push({
                    namespace,
                    key,
                    length,
                    issue: 'Traducción muy corta (<3 caracteres)',
                  });
                }
                
              } catch (error) {
                // Error al acceder a la traducción
              }
            });
            
          } catch (error) {
            // Namespace no existe, continuar
          }
        }
        
        const duration = Date.now() - startTime;
        const hasIssues = lengthIssues.length > 0;
        
        return {
          id: `length-metrics-${context.language}`,
          name: 'Métricas de Longitud',
          passed: !hasIssues,
          duration,
          error: hasIssues ? 
            `${lengthIssues.length} problemas de longitud encontrados` : undefined,
          warnings: lengthIssues.slice(0, 10).map(issue => 
            `${issue.namespace}.${issue.key}: ${issue.issue} (${issue.length} chars)`
          ),
          metadata: {
            lengthIssues,
            totalChecked: this.namespaces.length,
            language: context.language,
            averageLength: this.calculateAverageLength(),
          },
        };
      },
      {
        namespace: 'common',
      }
    );
  }

  /**
   * Test de namespaces faltantes - Verifica que todos los namespaces estén presentes
   */
  private createMissingNamespacesTest() {
    return Test.createTest(
      'missing-namespaces',
      'Namespaces Faltantes',
      'Verifica que todos los namespaces requeridos estén disponibles',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const missingNamespaces: string[] = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        for (const namespace of this.namespaces) {
          try {
            const translation = i18n.getFixedT(context.language)(namespace);
            // Intentar acceder a una clave común para verificar que el namespace existe
            translation('common.key');
          } catch (error) {
            // Namespace no existe o está vacío
            missingNamespaces.push(namespace);
          }
        }
        
        const duration = Date.now() - startTime;
        const hasMissing = missingNamespaces.length > 0;
        
        return {
          id: `missing-namespaces-${context.language}`,
          name: 'Namespaces Faltantes',
          passed: !hasMissing,
          duration,
          error: hasMissing ? 
            `${missingNamespaces.length} namespaces faltantes: ${missingNamespaces.join(', ')}` : undefined,
          metadata: {
            missingNamespaces,
            expectedNamespaces: this.namespaces,
            language: context.language,
          },
        };
      },
      {
        critical: true,
        namespace: 'common',
      }
    );
  }

  /**
   * Extraer claves de traducción de un objeto
   */
  private extractTranslationKeys(obj: any, prefix = ''): string[] {
    const keys: string[] = [];
    
    if (typeof obj === 'object' && obj !== null) {
      for (const key of Object.keys(obj)) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        const value = obj[key];
        
        if (typeof value === 'string') {
          keys.push(fullKey);
        } else if (typeof value === 'object') {
          keys.push(...this.extractTranslationKeys(value, fullKey));
        }
      }
    }
    
    return keys;
  }

  /**
   * Extraer placeholders de interpolación de una cadena
   */
  private extractPlaceholders(text: string): string[] {
    const placeholders: string[] = [];
    
    // Buscar {{variable}} y {variable}
    const patterns = [
      /\{\{\s*(\w+)\s*\}\}/g,
      /\{\s*(\w+)\s*\}/g,
    ];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        placeholders.push(match[1]);
      }
    });
    
    return [...new Set(placeholders)]; // Remover duplicados
  }

  /**
   * Calcular longitud promedio de traducciones
   */
  private calculateAverageLength(): number {
    // Esta función sería implementada para calcular estadísticas reales
    return 0; // Placeholder
  }
}

export default TranslationTests;