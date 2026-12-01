import { PDFDocument } from 'pdf-lib';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';



/** Imagens que vale a pena recomprimir como JPEG no navegador. */
const COMPRESSIBLE_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/bmp", "image/webp"]);
/** Abaixo disso o ganho não compensa a perda de qualidade. */
const MIN_IMAGE_BYTES_TO_COMPRESS = 200 * 1024;

/** Detecta assinatura digital embutida (dicionário /ByteRange de um campo /Sig). */
function hasDigitalSignature(buffer: ArrayBuffer): boolean {
  const text = new TextDecoder("latin1").decode(new Uint8Array(buffer));
  return text.includes("/ByteRange");
}

/**
 * Utilitário para otimização de documentos antes do upload.
 * Suporta compressão de imagens e PDFs no cliente para reduzir tráfego de rede e custo de storage.
 */
export const documentProcessor = {
  /**
   * Comprime uma imagem preservando a qualidade visual.
   * Útil para fotos de documentos, comprovantes, etc.
   */
  async compressImage(file: File, quality: number = 0.7): Promise<Blob> {
    if (!file.type.startsWith('image/')) return file;
    
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Limita dimensões máximas para evitar arquivos gigantes
        const MAX_WIDTH = 2500;
        const MAX_HEIGHT = 2500;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        // PNG com transparência (logos, assinaturas) não vira JPEG: mantém o original.
        if (ctx && file.type === "image/png") {
          ctx.drawImage(img, 0, 0, width, height);
          const { data } = ctx.getImageData(0, 0, width, height);
          for (let i = 3; i < data.length; i += 4) {
            if (data[i] < 255) {
              URL.revokeObjectURL(img.src);
              reject(new Error("png-com-transparencia"));
              return;
            }
          }
          ctx.clearRect(0, 0, width, height);
        }
        // JPEG não tem transparência: fundo branco evita áreas pretas.
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
        }
        ctx?.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(img.src);
        
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Erro na compressão da imagem"));
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = reject;
    });
  },

  /**
   * Comprime um arquivo PDF usando pdf-lib.
   * Tenta otimizar o documento sem remover metadados essenciais ou prejudicar texto.
   */
  async compressPdf(file: File): Promise<Blob> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      // PDF assinado digitalmente: regravar quebra a assinatura (o hash cobre os bytes originais).
      if (hasDigitalSignature(arrayBuffer)) return file;
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      
      // A otimização básica do pdf-lib ao salvar com object streams
      // já pode reduzir significativamente o tamanho de alguns PDFs
      const pdfBytes = await pdfDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });
      
      return new Blob([pdfBytes as any], { type: 'application/pdf' });
    } catch (error) {
      console.error("Erro ao comprimir PDF:", error);
      return file;
    }
  },

  /**
   * Envia o documento para processamento (ZIP/Optimization no cliente).
   */
  async optimizeDocument(file: File): Promise<Blob | File> {
    // Se for imagem, faz compressão local imediata.
    // Só formatos que o canvas decodifica com segurança; GIF (animação) e SVG (vetor) ficam como estão.
    if (COMPRESSIBLE_IMAGE_TYPES.has(file.type) && file.size >= MIN_IMAGE_BYTES_TO_COMPRESS) {
      try {
        const compressed = await this.compressImage(file);
        // Só substitui se ficou realmente menor (antes trocava sempre, às vezes aumentando o arquivo).
        if (compressed.size >= file.size) return file;
        const jpegName = file.name.replace(/\.(png|bmp|webp|jpe?g)$/i, "") + ".jpg";
        return new File([compressed], jpegName, { type: 'image/jpeg' });
      } catch (e) {
        console.warn("Falha na compressão local da imagem, seguindo com arquivo original", e);
        return file;
      }
    }

    // Se for PDF, tenta compressão estrutural
    if (file.type === 'application/pdf') {
      try {
        const compressed = await this.compressPdf(file);
        // Só substitui se for realmente menor
        if (compressed.size < file.size) {
          console.log(`PDF comprimido: ${(file.size / 1024 / 1024).toFixed(2)}MB -> ${(compressed.size / 1024 / 1024).toFixed(2)}MB`);
          return new File([compressed], file.name, { type: 'application/pdf' });
        }
        return file;
      } catch (e) {
        console.warn("Falha na compressão do PDF, seguindo com arquivo original", e);
        return file;
      }
    }

    return file;
  },

  /**
   * Calcula o número de páginas ou abas de um arquivo.
   * Suporta PDF (páginas), Imagens (1 página), Planilhas (número de abas), Word/Outros (mínimo 1).
   */
  async countPages(file: File): Promise<number> {
    const type = file.type.toLowerCase();
    const ext = file.name.split('.').pop()?.toLowerCase();

    // PDF: Conta páginas reais
    if (type === 'application/pdf' || ext === 'pdf') {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
        return pdfDoc.getPageCount();
      } catch (e) {
        console.warn("Falha ao contar páginas do PDF:", e);
        return 1;
      }
    }

    // Imagens: Sempre 1 página
    if (type.startsWith('image/')) {
      return 1;
    }

    // Planilhas: Conta número de planilhas (sheets)
    const spreadsheetTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ];
    if (spreadsheetTypes.includes(type) || ['xlsx', 'xls', 'csv'].includes(ext || '')) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array', bookSheets: true });
        return workbook.SheetNames.length || 1;
      } catch (e) {
        console.warn("Falha ao contar abas da planilha:", e);
        return 1;
      }
    }

    // Word: Tenta extrair contagem de páginas do docProps/app.xml
    if (type.includes('word') || ['docx', 'docm'].includes(ext || '')) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const zip = await JSZip.loadAsync(arrayBuffer);
        const appXml = await zip.file("docProps/app.xml")?.async("string");
        
        if (appXml) {
          const match = appXml.match(/<Pages>(\d+)<\/Pages>/);
          if (match && match[1]) {
            return parseInt(match[1], 10) || 1;
          }
        }
      } catch (e) {
        console.warn("Falha ao contar páginas do Word:", e);
      }
    }

    // Outros tipos (XML, TXT, etc): Mínimo 1
    return 1;

  }
};
